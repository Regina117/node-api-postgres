const request = require('supertest');
const app = require('../src/app');

// Helper function to generate unique email
const uniqueEmail = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).substring(7)}@example.com`;

describe('API Autotests - Complete Coverage', () => {
	let adminToken;
	let userToken;
	let adminUserId;
	let userUserId;
	let testRoleId;

	// Setup: Create test users
	beforeAll(async () => {
		// Create admin user
		const adminRes = await request(app)
			.post('/v1/auth/register')
			.send({
				name: 'Admin Test User',
				email: uniqueEmail('admin'),
				password: 'admin12345',
				roleId: 2,
			});
		
		if (adminRes.status === 201) {
			adminToken = adminRes.body.tokens.access.token;
			adminUserId = adminRes.body.user.id;
		}

		// Create regular user
		const userRes = await request(app)
			.post('/v1/auth/register')
			.send({
				name: 'Regular Test User',
				email: uniqueEmail('user'),
				password: 'user12345',
				roleId: 3,
			});
		
		if (userRes.status === 201) {
			userToken = userRes.body.tokens.access.token;
			userUserId = userRes.body.user.id;
		}
	});

	// ============================================
	// 1. AUTHENTICATION TESTS
	// ============================================

	describe('1. Authentication Tests', () => {
		test('1.1 POST /v1/auth/register - успешная регистрация user', async () => {
			const res = await request(app)
				.post('/v1/auth/register')
				.send({
					name: 'New User',
					email: uniqueEmail('newuser'),
					password: 'password123',
					roleId: 3,
				})
				.expect(201);

			expect(res.body).toHaveProperty('user');
			expect(res.body).toHaveProperty('tokens');
			expect(res.body.user.role_id).toBe(3);
		});

		test('1.2 POST /v1/auth/register - успешная регистрация admin', async () => {
			const res = await request(app)
				.post('/v1/auth/register')
				.send({
					name: 'New Admin',
					email: uniqueEmail('newadmin'),
					password: 'admin123',
					roleId: 2,
				})
				.expect(201);

			expect(res.body.user.role_id).toBe(2);
		});

		test('1.3 POST /v1/auth/register - ошибка без roleId', async () => {
			const res = await request(app)
				.post('/v1/auth/register')
				.send({
					name: 'Test',
					email: uniqueEmail('norole'),
					password: 'password123',
				})
				.expect(400);

			expect(res.body.message).toContain('roleId');
		});

		test('1.4 POST /v1/auth/register - ошибка с невалидным email', async () => {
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

		test('1.5 POST /v1/auth/register - ошибка со слабым паролем', async () => {
			const res = await request(app)
				.post('/v1/auth/register')
				.send({
					name: 'Test',
					email: uniqueEmail('weak'),
					password: 'weak',
					roleId: 3,
				})
				.expect(400);

			expect(res.body.message).toContain('password');
		});

		test('1.6 POST /v1/auth/login - успешный вход', async () => {
			const email = uniqueEmail('logintest');
			
			// Register first
			await request(app)
				.post('/v1/auth/register')
				.send({
					name: 'Login Test',
					email: email,
					password: 'password123',
					roleId: 3,
				})
				.expect(201);

			// Then login
			const res = await request(app)
				.post('/v1/auth/login')
				.send({
					email: email,
					password: 'password123',
				})
				.expect(200);

			expect(res.body).toHaveProperty('tokens');
			expect(res.body.tokens).toHaveProperty('access');
			expect(res.body.tokens).toHaveProperty('refresh');
		});

		test('1.7 POST /v1/auth/login - ошибка с неверным паролем', async () => {
			const res = await request(app)
				.post('/v1/auth/login')
				.send({
					email: 'admin@example.com',
					password: 'wrongpassword',
				})
				.expect(401);

			expect(res.body.message).toContain('password');
		});
	});

	// ============================================
	// 2. USERS API TESTS
	// ============================================

	describe('2. Users API Tests', () => {
		test('2.1 GET /v1/users - admin получает всех пользователей', async () => {
			const res = await request(app)
				.get('/v1/users')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(200);

			expect(res.body).toHaveProperty('users');
			expect(res.body.users).toHaveProperty('count');
			expect(res.body.users.count).toBeGreaterThan(0);
		});

		test('2.2 GET /v1/users - user не может получить всех', async () => {
			const res = await request(app)
				.get('/v1/users')
				.set('Authorization', `Bearer ${userToken}`)
				.expect(403);

			expect(res.body.message).toContain('permission');
		});

		test('2.3 GET /v1/users?limit=2 - пагинация', async () => {
			const res = await request(app)
				.get('/v1/users?limit=2')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(200);

			expect(res.body.users.rows.length).toBeLessThanOrEqual(2);
		});

		test('2.4 GET /v1/users?sortBy=name:asc - сортировка', async () => {
			const res = await request(app)
				.get('/v1/users?sortBy=name:asc')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(200);

			expect(res.body.users.rows.length).toBeGreaterThan(0);
		});

		test('2.5 GET /v1/users?roleId=2 - фильтр по roleId', async () => {
			const res = await request(app)
				.get('/v1/users?roleId=2')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(200);

			expect(res.body.users.count).toBeGreaterThan(0);
		});

		test('2.6 GET /v1/users/:id - получить пользователя по ID', async () => {
			const res = await request(app)
				.get(`/v1/users/${adminUserId}`)
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(200);

			expect(res.body).toHaveProperty('user');
			expect(res.body.user.id).toBe(adminUserId);
		});

		test('2.7 GET /v1/users/:id - user может получить свой профиль', async () => {
			const res = await request(app)
				.get(`/v1/users/${userUserId}`)
				.set('Authorization', `Bearer ${userToken}`)
				.expect(200);

			expect(res.body.user.id).toBe(userUserId);
		});

		test('2.8 GET /v1/users/:id - user не может получить чужой профиль', async () => {
			const res = await request(app)
				.get(`/v1/users/${adminUserId}`)
				.set('Authorization', `Bearer ${userToken}`)
				.expect(403);
		});

		test('2.9 PATCH /v1/users/:id - admin обновляет пользователя', async () => {
			const res = await request(app)
				.patch(`/v1/users/${userUserId}`)
				.set('Authorization', `Bearer ${adminToken}`)
				.send({
					name: 'Updated by Admin',
				})
				.expect(200);

			expect(res.body.user.name).toBe('Updated by Admin');
		});

		test('2.10 PATCH /v1/users/:id - user обновляет свой профиль', async () => {
			const res = await request(app)
				.patch(`/v1/users/${userUserId}`)
				.set('Authorization', `Bearer ${userToken}`)
				.send({
					name: 'Self Updated',
				})
				.expect(200);

			expect(res.body.user.name).toBe('Self Updated');
		});

		test('2.11 PATCH /v1/users/:id - user не может обновить чужого', async () => {
			const res = await request(app)
				.patch(`/v1/users/${adminUserId}`)
				.set('Authorization', `Bearer ${userToken}`)
				.send({
					name: 'Hacked',
				})
				.expect(403);
		});

		test('2.12 GET /v1/users - без токена', async () => {
			const res = await request(app)
				.get('/v1/users')
				.expect(500);

			expect(res.body.message).toContain('authorization');
		});

		test('2.13 GET /v1/users/:id - несуществующий ID', async () => {
			const res = await request(app)
				.get('/v1/users/99999')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(404);
		});
	});

	// ============================================
	// 3. ROLES API TESTS
	// ============================================

	describe('3. Roles API Tests', () => {
		test('3.1 POST /v1/roles - admin создает роль', async () => {
			const res = await request(app)
				.post('/v1/roles')
				.set('Authorization', `Bearer ${adminToken}`)
				.send({
					name: `TestRole-${Date.now()}`,
					description: 'Test role',
				});

			expect([200, 201]).toContain(res.status);
			expect(res.body).toHaveProperty('role');
			if (res.body.role && res.body.role.id) {
				testRoleId = res.body.role.id;
			}
		});

		test('3.2 POST /v1/roles - user не может создать роль', async () => {
			const res = await request(app)
				.post('/v1/roles')
				.set('Authorization', `Bearer ${userToken}`)
				.send({
					name: `UserRole-${Date.now()}`,
					description: 'Test',
				})
				.expect(403);
		});

		test('3.3 GET /v1/roles - admin получает все роли', async () => {
			const res = await request(app)
				.get('/v1/roles')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(200);

			expect(res.body).toHaveProperty('roles');
			expect(res.body.roles.count).toBeGreaterThanOrEqual(2);
		});

		test('3.4 GET /v1/roles - user не может получить роли', async () => {
			const res = await request(app)
				.get('/v1/roles')
				.set('Authorization', `Bearer ${userToken}`)
				.expect(403);
		});

		test('3.5 GET /v1/roles?limit=1 - пагинация', async () => {
			const res = await request(app)
				.get('/v1/roles?limit=1')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(200);

			expect(res.body.roles.rows.length).toBeLessThanOrEqual(1);
		});

		test('3.6 GET /v1/roles?sortBy=name:asc - сортировка', async () => {
			const res = await request(app)
				.get('/v1/roles?sortBy=name:asc')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(200);

			expect(res.body.roles.rows.length).toBeGreaterThan(0);
		});

		test('3.7 GET /v1/roles?name=admin - фильтр по имени', async () => {
			const res = await request(app)
				.get('/v1/roles?name=admin')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(200);
		});

		test('3.8 GET /v1/roles/:id - получить роль по ID', async () => {
			if (!testRoleId) {
				testRoleId = 2; // use default admin role
			}

			const res = await request(app)
				.get(`/v1/roles/${testRoleId}`)
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(200);

			expect(res.body).toHaveProperty('role');
		});

		test('3.9 PATCH /v1/roles/:id - admin обновляет роль', async () => {
			if (!testRoleId) return;

			const res = await request(app)
				.patch(`/v1/roles/${testRoleId}`)
				.set('Authorization', `Bearer ${adminToken}`)
				.send({
					description: 'Updated description',
				})
				.expect(200);

			expect(res.body).toHaveProperty('role');
		});

		test('3.10 GET /v1/roles - без токена', async () => {
			const res = await request(app)
				.get('/v1/roles')
				.expect(500);

			expect(res.body.message).toContain('authorization');
		});
	});

	// ============================================
	// 4. SECURITY TESTS
	// ============================================

	describe('4. Security Tests', () => {
		test('4.1 Отклонение запроса без токена', async () => {
			const res = await request(app)
				.get('/v1/users')
				.expect(500);

			expect(res.body.message).toContain('authorization');
		});

		test('4.2 Отклонение с невалидным токеном', async () => {
			const res = await request(app)
				.get('/v1/users')
				.set('Authorization', 'Bearer invalid-token-here')
				.expect(500);
		});

		test('4.3 Отклонение с подделанным токеном', async () => {
			const fakeToken = adminToken.slice(0, -10) + 'fake123456';
			const res = await request(app)
				.get('/v1/users')
				.set('Authorization', `Bearer ${fakeToken}`)
				.expect(500);
		});

		test('4.4 SQL injection защита', async () => {
			const res = await request(app)
				.post('/v1/auth/login')
				.send({
					email: "' OR '1'='1",
					password: 'password',
				})
				.expect(500);
		});

		test('4.5 XSS защита в имени пользователя', async () => {
			const res = await request(app)
				.post('/v1/auth/register')
				.send({
					name: '<script>alert("XSS")</script>',
					email: uniqueEmail('xss'),
					password: 'password123',
					roleId: 3,
				})
				.expect(201);

			expect(res.body.user.name).not.toContain('<script>');
		});

		test('4.6 Отклонение отрицательного limit', async () => {
			const res = await request(app)
				.get('/v1/users?limit=-1')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(400);
		});

		test('4.7 Отклонение нулевого limit', async () => {
			const res = await request(app)
				.get('/v1/users?limit=0')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(400);
		});

		test('4.8 Root path редирект на docs', async () => {
			const res = await request(app)
				.get('/')
				.expect(302);

			expect(res.headers.location).toBe('/v1/docs/');
		});

		test('4.9 Favicon не требует авторизации', async () => {
			const res = await request(app)
				.get('/favicon.ico')
				.expect(404);
		});

		test('4.10 Docs доступны без токена', async () => {
			const res = await request(app)
				.get('/v1/docs/')
				.expect(200);

			expect(res.text).toContain('Swagger');
		});
	});

	// ============================================
	// 5. ACCESS CONTROL TESTS
	// ============================================

	describe('5. Access Control Tests', () => {
		test('5.1 Admin имеет readAny доступ к users', async () => {
			const res = await request(app)
				.get('/v1/users')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(200);
		});

		test('5.2 Admin имеет readAny доступ к roles', async () => {
			const res = await request(app)
				.get('/v1/roles')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(200);
		});

		test('5.3 User НЕ имеет readAny доступа к users', async () => {
			const res = await request(app)
				.get('/v1/users')
				.set('Authorization', `Bearer ${userToken}`)
				.expect(403);
		});

		test('5.4 User НЕ имеет доступа к roles', async () => {
			const res = await request(app)
				.get('/v1/roles')
				.set('Authorization', `Bearer ${userToken}`)
				.expect(403);
		});

		test('5.5 User может читать свой профиль (readOwn)', async () => {
			const res = await request(app)
				.get(`/v1/users/${userUserId}`)
				.set('Authorization', `Bearer ${userToken}`)
				.expect(200);

			expect(res.body.user.id).toBe(userUserId);
		});

		test('5.6 User может обновлять свой профиль (updateOwn)', async () => {
			const res = await request(app)
				.patch(`/v1/users/${userUserId}`)
				.set('Authorization', `Bearer ${userToken}`)
				.send({
					name: 'User Self Update',
				})
				.expect(200);
		});

		test('5.7 User НЕ может создавать роли', async () => {
			const res = await request(app)
				.post('/v1/roles')
				.set('Authorization', `Bearer ${userToken}`)
				.send({
					name: 'Hacked Role',
					description: 'Test',
				})
				.expect(403);
		});

		test('5.8 User НЕ может обновлять других users', async () => {
			const res = await request(app)
				.patch(`/v1/users/${adminUserId}`)
				.set('Authorization', `Bearer ${userToken}`)
				.send({
					name: 'Hacked',
				})
				.expect(403);
		});

		test('5.9 User НЕ может удалять других users', async () => {
			const res = await request(app)
				.delete(`/v1/users/${adminUserId}`)
				.set('Authorization', `Bearer ${userToken}`)
				.expect(403);
		});

		test('5.10 Admin может обновлять любого user', async () => {
			const res = await request(app)
				.patch(`/v1/users/${userUserId}`)
				.set('Authorization', `Bearer ${adminToken}`)
				.send({
					name: 'Admin Updated User',
				})
				.expect(200);
		});
	});

	// ============================================
	// 6. VALIDATION TESTS
	// ============================================

	describe('6. Validation Tests', () => {
		test('6.1 Отклонение пустого body при UPDATE user', async () => {
			const res = await request(app)
				.patch(`/v1/users/${userUserId}`)
				.set('Authorization', `Bearer ${adminToken}`)
				.send({})
				.expect(400);
		});

		test('6.2 Отклонение невалидного email формата', async () => {
			const res = await request(app)
				.patch(`/v1/users/${userUserId}`)
				.set('Authorization', `Bearer ${adminToken}`)
				.send({
					email: 'not-an-email',
				})
				.expect(400);
		});

		test('6.3 Отклонение слабого пароля', async () => {
			const res = await request(app)
				.patch(`/v1/users/${userUserId}`)
				.set('Authorization', `Bearer ${adminToken}`)
				.send({
					password: 'weak',
				})
				.expect(400);
		});

		test('6.4 Отклонение пустого body при UPDATE role', async () => {
			if (!testRoleId) testRoleId = 2;
			
			const res = await request(app)
				.patch(`/v1/roles/${testRoleId}`)
				.set('Authorization', `Bearer ${adminToken}`)
				.send({})
				.expect(400);
		});
	});

	// ============================================
	// 7. ERROR HANDLING TESTS
	// ============================================

	describe('7. Error Handling Tests', () => {
		test('7.1 404 для несуществующего endpoint', async () => {
			const res = await request(app)
				.get('/v1/nonexistent')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(404);

			expect(res.body.message).toContain('Not found');
		});

		test('7.2 404 для несуществующего user ID', async () => {
			const res = await request(app)
				.get('/v1/users/99999')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(404);
		});

		test('7.3 404 для несуществующего role ID', async () => {
			const res = await request(app)
				.get('/v1/roles/99999')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(404);
		});

		test('7.4 400 при невалидных query параметрах', async () => {
			const res = await request(app)
				.get('/v1/users?page=-1')
				.set('Authorization', `Bearer ${adminToken}`)
				.expect(400);
		});
	});
});
