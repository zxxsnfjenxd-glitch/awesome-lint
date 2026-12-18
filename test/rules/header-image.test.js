import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import remarkLint from 'remark-lint';
import lint from '../_lint.js';
import headerImageRule from '../../rules/header-image.js';

describe('rules › header-image', () => {
	const config = {
		plugins: [
			remarkLint,
			headerImageRule,
		],
	};

	const message = 'Header image should be an SVG or a high-DPI image (for example, `@2x`)';

	for (const name of ['success-svg-after-heading', 'success-retina', 'success-srcset', 'success-no-image']) {
		it(name, async () => {
			const messages = await lint({config, filename: `test/fixtures/header-image/${name}.md`});
			assert.deepEqual(messages, []);
		});
	}

	it('error-png-after-heading', async () => {
		const messages = await lint({config, filename: 'test/fixtures/header-image/error-png-after-heading.md'});
		assert.deepEqual(messages, [{line: 3, ruleId: 'awesome-header-image', message}]);
	});

	it('error-jpg-in-heading', async () => {
		const messages = await lint({config, filename: 'test/fixtures/header-image/error-jpg-in-heading.md'});
		assert.deepEqual(messages, [{line: 1, ruleId: 'awesome-header-image', message}]);
	});

	it('error-leading-html', async () => {
		const messages = await lint({config, filename: 'test/fixtures/header-image/error-leading-html.md'});
		assert.deepEqual(messages, [{line: 1, ruleId: 'awesome-header-image', message}]);
	});
});
