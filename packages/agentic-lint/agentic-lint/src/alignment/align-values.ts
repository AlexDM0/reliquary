import { defineRule } from '@oxlint/plugins';

import type {
  Comment,
  Context,
  ESTree,
  SourceCode,
  Token
} from '@oxlint/plugins';

type ObjectMember = ESTree.ObjectExpression['properties'][number] | ESTree.ImportAttribute;
type ObjectKeyValue = ESTree.ObjectProperty | ESTree.ImportAttribute;
type TypeBodyMember = ESTree.ClassBody['body'][number] | ESTree.TSInterfaceBody['body'][number];
type KeyTypeMember = ESTree.PropertyDefinition | ESTree.TSPropertySignature | ESTree.TSIndexSignature;

const LINE_TERMINATOR_PATTERN = new RegExp('[\\n\\r\\u2028\\u2029]', 'u');
const ASCII_PATTERN = /^[\x20-\x7F]*$/u;

let graphemeSegmenter: Intl.Segmenter | undefined;

function graphemeWidth(text: string): number {
  if (ASCII_PATTERN.test(text)) {
    return text.length;
  }

  graphemeSegmenter ??= new Intl.Segmenter();

  return [...graphemeSegmenter.segment(text)].length;
}

function isPunctuator(value: string) {
  return (token: Token | Comment): boolean => token.type === 'Punctuator' && token.value === value;
}

const isColonToken = isPunctuator(':');

function lineOf(sourceCode: SourceCode, offset: number): number {
  return sourceCode.getLocFromIndex(offset).line;
}

function visualColumnOf(sourceCode: SourceCode, offset: number): number {
  const { line, column } = sourceCode.getLocFromIndex(offset);

  return graphemeWidth((sourceCode.lines[line - 1] ?? '').slice(0, column));
}

// An unbroken run of comments between two members keeps them in one group, as in @stylistic/key-spacing.
function commentsBridgeTheGap(sourceCode: SourceCode, previousStartLine: number, candidate: ESTree.Node, candidateLine: number): boolean {
  const leadingComments = sourceCode.getCommentsBefore(candidate);
  const [firstComment] = leadingComments;
  const lastComment = leadingComments.at(-1);

  if (firstComment === undefined || lastComment === undefined) {
    return false;
  }

  const touchesPrevious = lineOf(sourceCode, firstComment.range[0]) - previousStartLine <= 1;
  const touchesCandidate = candidateLine - lineOf(sourceCode, lastComment.range[1]) <= 1;
  const isUnbroken = leadingComments.every((comment, commentIndex) => {
    const previousComment = leadingComments[commentIndex - 1];

    return previousComment === undefined || lineOf(sourceCode, comment.range[0]) - lineOf(sourceCode, previousComment.range[1]) <= 1;
  });

  return touchesPrevious && touchesCandidate && isUnbroken;
}

function isObjectKeyValue(member: ObjectMember): member is ObjectKeyValue {
  if (member.type === 'ImportAttribute') {
    return true;
  }

  return member.type === 'Property' && !member.method && !member.shorthand && member.kind === 'init';
}

function colonAfterKey(sourceCode: SourceCode, member: ObjectKeyValue): Token | null {
  return sourceCode.getTokenAfter(member.key, { filter: isColonToken });
}

function objectValueStartLine(sourceCode: SourceCode, member: ObjectMember): number {
  const colonToken = isObjectKeyValue(member) ? colonAfterKey(sourceCode, member) : null;
  const firstValueToken = colonToken === null ? null : sourceCode.getTokenAfter(colonToken);

  return lineOf(sourceCode, (firstValueToken ?? member).range[0]);
}

function continuesObjectGroup(sourceCode: SourceCode, previousMember: ObjectMember, candidate: ObjectMember): boolean {
  const previousStartLine = lineOf(sourceCode, previousMember.range[0]);
  const candidateLine = objectValueStartLine(sourceCode, candidate);

  return candidateLine - previousStartLine <= 1 || commentsBridgeTheGap(sourceCode, previousStartLine, candidate, candidateLine);
}

function splitObjectGroups(sourceCode: SourceCode, members: ObjectMember[]): ObjectMember[][] {
  const groups: ObjectMember[][] = [];

  for (const member of members) {
    const currentGroup = groups.at(-1);
    const previousMember = currentGroup?.at(-1);

    if (currentGroup !== undefined && previousMember !== undefined && continuesObjectGroup(sourceCode, previousMember, member)) {
      currentGroup.push(member);
    } else {
      groups.push([member]);
    }
  }

  return groups;
}

function whitespaceAroundColon(sourceCode: SourceCode, member: ObjectKeyValue): { beforeColon: string; afterColon: string } | null {
  const match = /(\s*):(\s*)/u.exec(sourceCode.text.slice(member.key.range[1], member.value.range[0]));

  return match === null ? null : { beforeColon: match[1] ?? '', afterColon: match[2] ?? '' };
}

function reportObjectSpacing(context: Context, member: ObjectKeyValue, side: 'key' | 'value', whitespace: string, expectedSpaces: number): void {
  const { sourceCode } = context;
  const difference = whitespace.length - expectedSpaces;
  const isValueOnNextLine = expectedSpaces > 0 && LINE_TERMINATOR_PATTERN.test(whitespace);
  const colonToken = colonAfterKey(sourceCode, member);

  if (difference === 0 || isValueOnNextLine || colonToken === null) {
    return;
  }

  const neighbourToken = side === 'key'
    ? sourceCode.getTokenBefore(colonToken, { includeComments: true })
    : sourceCode.getTokenAfter(colonToken, { includeComments: true });

  if (neighbourToken === null) {
    return;
  }

  context.report({
    node:      side === 'key' ? member.key : member.value,
    messageId: side === 'key' ? 'spaceBeforeColon' : 'misalignedValue',
    data:      { expected: String(expectedSpaces), actual: String(whitespace.length) },
    fix:       (fixer) => {
      if (side === 'key') {
        return difference > 0
          ? fixer.removeRange([neighbourToken.range[1], neighbourToken.range[1] + difference])
          : fixer.insertTextAfter(neighbourToken, ' '.repeat(-difference));
      }

      return difference > 0
        ? fixer.removeRange([neighbourToken.range[0] - difference, neighbourToken.range[0]])
        : fixer.insertTextBefore(neighbourToken, ' '.repeat(-difference));
    },
  });
}

function checkObjectMember(context: Context, member: ObjectKeyValue, expectedSpacesAfterColon: number): void {
  const whitespace = whitespaceAroundColon(context.sourceCode, member);

  if (whitespace !== null) {
    reportObjectSpacing(context, member, 'key', whitespace.beforeColon, 0);
    reportObjectSpacing(context, member, 'value', whitespace.afterColon, expectedSpacesAfterColon);
  }
}

function objectKeyWidth(sourceCode: SourceCode, member: ObjectKeyValue): number {
  const colonToken = colonAfterKey(sourceCode, member);
  const lastKeyToken = colonToken === null ? null : sourceCode.getTokenBefore(colonToken);

  return graphemeWidth(sourceCode.text.slice(member.range[0], (lastKeyToken ?? member.key).range[1]));
}

function checkObjectMembers(context: Context, members: ObjectMember[]): void {
  const { sourceCode } = context;

  for (const group of splitObjectGroups(sourceCode, members)) {
    const keyValues = group.filter(isObjectKeyValue);
    const firstKeyValue = keyValues[0];
    const lastKeyValue = keyValues.at(-1);

    if (firstKeyValue === undefined || lastKeyValue === undefined) {
      continue;
    }

    if (lineOf(sourceCode, firstKeyValue.range[0]) === lineOf(sourceCode, lastKeyValue.range[1])) {
      keyValues.forEach((member) => checkObjectMember(context, member, 1));
      continue;
    }

    const widths = keyValues.map((member) => objectKeyWidth(sourceCode, member));
    const targetWidth = Math.max(...widths) + 1;

    keyValues.forEach((member, memberIndex) => checkObjectMember(context, member, targetWidth - (widths[memberIndex] ?? 0)));
  }
}

function checkObjectExpression(context: Context, node: ESTree.ObjectExpression): void {
  const { sourceCode } = context;

  if (lineOf(sourceCode, node.range[0]) === lineOf(sourceCode, node.range[1])) {
    for (const member of node.properties) {
      if (isObjectKeyValue(member)) {
        checkObjectMember(context, member, 1);
      }
    }

    return;
  }

  checkObjectMembers(context, node.properties);
}

function checkImportAttributes(context: Context, attributes: ESTree.ImportAttribute[] | null | undefined): void {
  const { sourceCode } = context;
  const firstAttribute = attributes?.[0];
  const lastAttribute = attributes?.at(-1);

  if (attributes === null || attributes === undefined || firstAttribute === undefined || lastAttribute === undefined) {
    return;
  }

  const openingBrace = sourceCode.getTokenBefore(firstAttribute, { filter: isPunctuator('{') });
  const closingBrace = sourceCode.getTokenAfter(lastAttribute, { filter: isPunctuator('}') });

  if (openingBrace !== null && closingBrace !== null && lineOf(sourceCode, openingBrace.range[0]) === lineOf(sourceCode, closingBrace.range[1])) {
    attributes.forEach((attribute) => checkObjectMember(context, attribute, 1));

    return;
  }

  checkObjectMembers(context, attributes);
}

function isKeyTypeMember(member: TypeBodyMember): member is KeyTypeMember {
  const isKeyTypeNode = member.type === 'PropertyDefinition' || member.type === 'TSPropertySignature' || member.type === 'TSIndexSignature';

  return isKeyTypeNode && Boolean(member.typeAnnotation);
}

function typeAnnotationOf(member: KeyTypeMember): ESTree.TSTypeAnnotation {
  // isKeyTypeMember has established that the annotation exists.
  return member.typeAnnotation as ESTree.TSTypeAnnotation;
}

function typeKeyEnd(sourceCode: SourceCode, member: KeyTypeMember): number {
  const keyNode = member.type === 'TSIndexSignature' ? member.parameters.at(-1) : member.key;

  if (keyNode === undefined) {
    return member.range[0];
  }

  if (member.type === 'TSIndexSignature') {
    const closingBracket = sourceCode.getTokenAfter(keyNode, { filter: isPunctuator(']') });

    return (closingBracket ?? keyNode).range[1];
  }

  const colonToken = sourceCode.getTokenAfter(keyNode, { filter: isColonToken });
  const lastKeyToken = colonToken === null ? null : sourceCode.getTokenBefore(colonToken);

  return (lastKeyToken ?? keyNode).range[1];
}

function colonOfType(sourceCode: SourceCode, member: KeyTypeMember): Token | null {
  return sourceCode.getTokenBefore(typeAnnotationOf(member).typeAnnotation, { filter: isColonToken });
}

function isApplicableTypeMember(sourceCode: SourceCode, member: TypeBodyMember): member is KeyTypeMember {
  return isKeyTypeMember(member) && lineOf(sourceCode, typeAnnotationOf(member).range[0]) === lineOf(sourceCode, member.range[1]);
}

function typeValueStartLine(sourceCode: SourceCode, member: TypeBodyMember): number {
  return lineOf(sourceCode, isKeyTypeMember(member) ? typeAnnotationOf(member).range[0] : member.range[0]);
}

function continuesTypeGroup(sourceCode: SourceCode, previousMember: TypeBodyMember, candidate: TypeBodyMember): boolean {
  const previousStartLine = lineOf(sourceCode, previousMember.range[0]);
  const candidateLine = typeValueStartLine(sourceCode, candidate);

  if (candidateLine === previousStartLine) {
    return false;
  }

  return candidateLine - previousStartLine === 1 || commentsBridgeTheGap(sourceCode, previousStartLine, candidate, candidateLine);
}

function checkSpaceBeforeTypeColon(context: Context, member: KeyTypeMember): void {
  const { sourceCode } = context;
  const keyEnd = typeKeyEnd(sourceCode, member);
  const colonToken = colonOfType(sourceCode, member);

  if (colonToken === null || colonToken.range[0] === keyEnd) {
    return;
  }

  context.report({
    node:      member,
    messageId: 'spaceBeforeColon',
    fix:       (fixer) => fixer.removeRange([keyEnd, colonToken.range[0]]),
  });
}

function checkTypeValueSpacing(context: Context, member: KeyTypeMember, alignColumn: number | null): void {
  const { sourceCode } = context;
  const colonToken = colonOfType(sourceCode, member);
  const firstTypeTokenOrComment = colonToken === null ? null : sourceCode.getTokenAfter(colonToken, { includeComments: true });
  const typeNode = typeAnnotationOf(member).typeAnnotation;

  // @stylistic would remove the comment here along with the spaces; a member with a comment after its colon is left as written.
  if (colonToken === null || firstTypeTokenOrComment === null || firstTypeTokenOrComment.range[0] !== typeNode.range[0]) {
    return;
  }

  const actualSpaces = visualColumnOf(sourceCode, typeNode.range[0]) - visualColumnOf(sourceCode, colonToken.range[1]);
  const expectedSpaces = alignColumn === null ? 1 : alignColumn - visualColumnOf(sourceCode, colonToken.range[1]);
  const difference = actualSpaces - expectedSpaces;

  if (difference === 0) {
    return;
  }

  context.report({
    node:      typeNode,
    messageId: 'misalignedValue',
    data:      { expected: String(expectedSpaces), actual: String(actualSpaces) },
    fix:       (fixer) => (difference > 0
      ? fixer.removeRange([typeNode.range[0] - difference, typeNode.range[0]])
      : fixer.insertTextBefore(typeNode, ' '.repeat(-difference))),
  });
}

function checkTypeAlignGroup(context: Context, group: TypeBodyMember[]): void {
  const { sourceCode } = context;
  const keyEndColumns = group.filter(isKeyTypeMember).map((member) => visualColumnOf(sourceCode, typeKeyEnd(sourceCode, member)));
  const alignColumn = Math.max(0, ...keyEndColumns.map((keyEndColumn) => keyEndColumn + ':'.length + 1));

  for (const member of group) {
    if (isApplicableTypeMember(sourceCode, member)) {
      checkTypeValueSpacing(context, member, alignColumn);
      checkSpaceBeforeTypeColon(context, member);
    }
  }
}

function checkTypeBody(context: Context, members: TypeBodyMember[]): void {
  const { sourceCode } = context;
  const alignGroups: TypeBodyMember[][] = [];
  const unalignedMembers: TypeBodyMember[] = [];
  let currentGroup: TypeBodyMember[] = [];
  let previousMember: TypeBodyMember | undefined;

  alignGroups.push(currentGroup);

  for (const member of members) {
    const lastGroupMember = currentGroup.at(-1) === previousMember ? currentGroup.at(-1) : undefined;

    if (lastGroupMember !== undefined && continuesTypeGroup(sourceCode, lastGroupMember, member)) {
      currentGroup.push(member);
    } else if (previousMember !== undefined && lineOf(sourceCode, previousMember.range[0]) === lineOf(sourceCode, member.range[0])) {
      if (lastGroupMember !== undefined) {
        unalignedMembers.push(lastGroupMember);
        currentGroup.pop();
      }

      unalignedMembers.push(member);
    } else {
      currentGroup = [member];
      alignGroups.push(currentGroup);
    }

    previousMember = member;
  }

  for (const group of alignGroups) {
    if (group.length >= 2) {
      checkTypeAlignGroup(context, group);
    } else {
      unalignedMembers.push(...group);
    }
  }

  for (const member of unalignedMembers) {
    if (isApplicableTypeMember(sourceCode, member)) {
      checkSpaceBeforeTypeColon(context, member);
      checkTypeValueSpacing(context, member, null);
    }
  }
}

/** Aligns the values of consecutive key-value members, with the same result as @stylistic/key-spacing in strict value-alignment mode. */
export const alignValuesRule = defineRule({
  meta: {
    type:     'layout',
    fixable:  'whitespace',
    docs:     { description: 'Align the values of consecutive key-value members one space after the longest key.' },
    messages: {
      spaceBeforeColon: 'No space is allowed between a key and its colon.',
      misalignedValue:  'Expected {{expected}} space(s) before the value, found {{actual}}.',
    },
  },
  createOnce(context) {
    return {
      ObjectExpression:       (node) => checkObjectExpression(context, node),
      ImportDeclaration:      (node) => checkImportAttributes(context, node.attributes),
      ExportNamedDeclaration: (node) => checkImportAttributes(context, node.attributes),
      ExportAllDeclaration:   (node) => checkImportAttributes(context, node.attributes),
      ClassBody:              (node) => checkTypeBody(context, node.body),
      TSInterfaceBody:        (node) => checkTypeBody(context, node.body),
      TSTypeLiteral:          (node) => checkTypeBody(context, node.members),
    };
  },
});
