module.exports = {
	testEnvironment: 'node',
	testMatch: ['**/tests/**/*.test.js'],
	collectCoverageFrom: [
		'src/**/*.js',
		'!src/index.js',
		'!src/docs/**',
		'!src/db/migrations/**',
		'!src/db/seeders/**',
	],
	coveragePathIgnorePatterns: ['/node_modules/'],
	coverageThreshold: {
		global: {
			branches: 70,
			functions: 70,
			lines: 70,
			statements: 70,
		},
	},
	testTimeout: 30000,
	verbose: true,
};
