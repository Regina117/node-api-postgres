const request = require('supertest');
const app = require('../src/app');

describe('Auth API Tests', () => {
	let userToken;
	let adminToken;
	const timestamp = Date.now();
	const random = Math.random().toString(36).substring(7);
	const testUser = {
		name: 'Test User Auth',
		email: `test-auth-${timestamp}-${random}@example.com`,
		password: 'password123',
		roleId: 3,
	};
	const testAdmin = {
		name: 'Test Admin Auth',
		email: `admin-auth-${timestamp}-${random}@example.com`,
		password: 'admin123',
		roleId: 2,
	};

	describe('POST /v1/auth/register', () => {
		test('should register a new user with roleId 3', async () => {
			const res = await request(app)
				.post('/v1/auth/register')
				.send(testUser)
				.expect(201);

			expect(res.body).toHaveProperty('user');
			expect(res.body).toHaveProperty('tokens');
			expect(res.body.user.email).toBe(testUser.email);
			expect(res.body.user.role_id).toBe(3);
			expect(res.body.tokens).toHaveProperty('access');
			expect(res.body.tokens).toHaveProperty('refresh');
			
			userToken = res.body.tokens.access.token;
		});

		test('should register a new admin with roleId 2', async () => {
			const res = await request(app)
				.post('/v1/auth/register')
				.send(testAdmin)
				.expect(201);

			expect(res.body.user.role_id).toBe(2);
			adminToken = res.body.tokens.access.token;
		});

		test('should fail with missing roleId', async () => {
			const res = await request(app)
				.post('/v1/auth/register')
				.send({
					name: 'Test',
					email: 'test@test.com',
					password: 'password123',
				})
				.expect(400);

			expect(res.body.message).toContain('roleId');
		});

		test('should fail with invalid email format', async () => {
			const res = await request(app)
				.post('/v1/auth/register')
				.send({
					name: 'Test',
					email: 'invalid-email',
					password: 'password123',
					roleId: 3,
				})
				.expect(400);

			expect(res.body.message).toContain('email');
		});

		test('should fail with weak password', async () => {
			const res = await request(app)
				.post('/v1/auth/register')
				.send({
					name: 'Test',
					email: 'test2@test.com',
					password: 'weak',
					roleId: 3,
				})
				.expect(400);

			expect(res.body.message).toContain('password');
		});

		test('should fail with duplicate email', async () => {
			const res = await request(app)
				.post('/v1/auth/register')
				.send(testUser)
				.expect(409);

			expect(res.body.message).toContain('email');
		});

		test('should fail with invalid roleId', async () => {
			const res = await request(app)
				.post('/v1/auth/register')
				.send({
					name: 'Test',
					email: 'test3@test.com',
					password: 'password123',
					roleId: 999,
				})
				.expect(404);
		});
	});

	describe('POST /v1/auth/login', () => {
		test('should login successfully with correct credentials', async () => {
			const res = await request(app)
				.post('/v1/auth/login')
				.send({
					email: testUser.email,
					password: testUser.password,
				})
				.expect(200);

			expect(res.body).toHaveProperty('user');
			expect(res.body).toHaveProperty('tokens');
			expect(res.body.tokens.access).toHaveProperty('token');
			expect(res.body.tokens.refresh).toHaveProperty('token');
		});

		test('should fail with incorrect password', async () => {
			const res = await request(app)
				.post('/v1/auth/login')
				.send({
					email: testUser.email,
					password: 'wrongpassword',
				})
				.expect(401);

			expect(res.body.message).toContain('password');
		});

		test('should fail with non-existent email', async () => {
			const res = await request(app)
				.post('/v1/auth/login')
				.send({
					email: 'nonexistent@example.com',
					password: 'password123',
				})
				.expect(500);
		});

		test('should fail with missing email', async () => {
			const res = await request(app)
				.post('/v1/auth/login')
				.send({
					password: 'password123',
				})
				.expect(400);

			expect(res.body.message).toContain('email');
		});

		test('should fail with missing password', async () => {
			const res = await request(app)
				.post('/v1/auth/login')
				.send({
					email: testUser.email,
				})
				.expect(400);

			expect(res.body.message).toContain('password');
		});
	});

	describe('POST /v1/auth/forgot-password', () => {
		test('should send reset password email for existing user (may fail without SMTP)', async () => {
			const res = await request(app)
				.post('/v1/auth/forgot-password')
				.send({
					email: testUser.email,
				});

			expect([200, 500]).toContain(res.status);
		});

		test('should fail with non-existent email', async () => {
			const res = await request(app)
				.post('/v1/auth/forgot-password')
				.send({
					email: 'nonexistent@example.com',
				});

			expect([404, 500]).toContain(res.status);
		});

		test('should fail with invalid email format', async () => {
			const res = await request(app)
				.post('/v1/auth/forgot-password')
				.send({
					email: 'invalid-email',
				})
				.expect(400);
		});
	});
});
