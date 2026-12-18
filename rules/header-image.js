import {lintRule} from 'unified-lint-rule';

const awesomeBadgePattern = /awesome\.re\/badge(?:-flat2?)?\.svg(?:[?#]|$)/i;
const svgPattern = /\.svg(?:[?#]|$)/i;
const retinaPattern = /@[23]x\.[a-z\d]+(?:[?#]|$)/i;

const isBadge = url => awesomeBadgePattern.test(url) || /img\.shields\.io\//i.test(url);

const isHighDpi = (url, attributes = '') => {
	if (svgPattern.test(url) || retinaPattern.test(url)) {
		return true;
	}

	// A `srcset` with a 2x (or higher) candidate, or a width descriptor
	// at least twice the displayed width, counts as high-DPI.
	const srcset = /\bsrcset\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attributes);
	if (srcset) {
		const value = srcset[1] ?? srcset[2] ?? '';
		if (/(?:^|,)\s*\S+\s+[23](?:\.\d+)?x\b/.test(value)) {
			return true;
		}
	}

	return false;
};

const htmlImages = html => {
	const images = [];
	const pattern = /<img\b([^>]*)>/gi;
	let match;
	while ((match = pattern.exec(html)) !== null) {
		const attributes = match[1];
		const source = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attributes);
		const url = source?.[1] ?? source?.[2] ?? source?.[3];
		if (url) {
			images.push({url, attributes});
		}
	}

	return images;
};

const nodeImages = node => {
	const images = [];
	const walk = current => {
		if (current.type === 'image' && current.url) {
			images.push({url: current.url, attributes: ''});
		}

		if (current.type === 'html' && typeof current.value === 'string') {
			images.push(...htmlImages(current.value));
		}

		for (const child of current.children ?? []) {
			walk(child);
		}
	};

	walk(node);
	return images;
};

const headerImageRule = lintRule('remark-lint:awesome-header-image', (ast, file) => {
	const children = ast.children ?? [];
	const headingIndex = children.findIndex(node => node.type === 'heading' && node.depth === 1);
	if (headingIndex === -1) {
		return;
	}

	// Header images can appear in leading HTML blocks before the main
	// heading, inside the heading itself, or in the block immediately
	// following it (the common `# Title` then `<img>` layout).
	const candidates = [];
	for (const node of children.slice(0, headingIndex)) {
		if (node.type === 'html') {
			candidates.push(...nodeImages(node).map(image => ({...image, node})));
		}
	}

	candidates.push(...nodeImages(children[headingIndex]).map(image => ({...image, node: children[headingIndex]})));

	const next = children[headingIndex + 1];
	if (next && (next.type === 'html' || next.type === 'paragraph')) {
		candidates.push(...nodeImages(next).map(image => ({...image, node: next})));
	}

	for (const {url, attributes, node} of candidates) {
		if (isBadge(url)) {
			continue;
		}

		if (!isHighDpi(url, attributes)) {
			file.message('Header image should be an SVG or a high-DPI image (for example, `@2x`)', node);
		}
	}
});

export default headerImageRule;
