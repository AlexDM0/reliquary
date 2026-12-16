import { describe, test } from 'bun:test';
import { RuleTester }     from 'oxlint/plugins-dev';

RuleTester.describe = describe;
RuleTester.it = test;
