const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { nanoid } = require("nanoid");
const { 
  authMiddleware, 
  JWT_SECRET, 
  REFRESH_SECRET,      
  ACCESS_EXPIRES_IN,   
  REFRESH_EXPIRES_IN  
} = require("../middleware/authJwt");

const router = express.Router();

/**
 * Учебное хранилище пользователей.
 * Здесь НЕТ базы данных: пользователи живут в памяти процесса Node.js.
 *
 * Важно:
 * - После перезапуска сервера массив users очищается.
 * - В реальных проектах вместо users[] будет БД (Postgres, Mongo, SQLite) или файл.
 * - В users[] мы НЕ храним пароль, только bcrypt-хеш (passwordHash).
 */
const { users } = require("../store/usersStore");
const refreshTokens = new Set();
function generateAccessToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    JWT_SECRET,
    { expiresIn: ACCESS_EXPIRES_IN }
  );
}

function generateRefreshToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role:user.role },
    REFRESH_SECRET,
    { expiresIn: REFRESH_EXPIRES_IN }
  );
}

/**
 * @swagger
 * tags:
 *   - name: Auth
 *     description: Регистрация и вход (практики 7–8)
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Регистрация пользователя
 *     description: Создаёт пользователя и сохраняет пароль в виде bcrypt-хеша.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, first_name, last_name, password]
 *             properties:
 *               email: { type: string, example: "ivan@mail.ru" }
 *               first_name: { type: string, example: "Иван" }
 *               last_name: { type: string, example: "Иванов" }
 *               password: { type: string, example: "qwerty123" }
 *     responses:
 *       201:
 *         description: Пользователь создан
 *       400:
 *         description: Некорректные данные
 */
router.post("/register", async (req, res) => {
  // 1) Из тела запроса (JSON) берём поля пользователя
  // req.body появляется благодаря app.use(express.json()) в app.js
  const email = req.body?.email?.trim() || "";
  const first_name = req.body?.first_name?.trim() || "";
  const last_name = req.body?.last_name?.trim() || "";
  const password = req.body?.password || "";

  if (!email){
    return res.status(400).json({
      error:"validation_error",
      message: "Email обязателен",
    });
  }
  if (!first_name){
    return res.status(400).json({
      error:"validation_error",
      message: "Имя обязательно",
    });
  }
  if (!last_name){
    return res.status(400).json({
      error:"validation_error",
      message: "Фамилия обязательна",
    });
  }
  if (!password){
    return res.status(400).json({
      error:"validation_error",
      message: "Пароль обязателен",
    });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      error: "validation_error",
      message: "Некорректный формат email",
    });
  }
  if (password.length<6){
    return res.status(400).json({
      error:"validation_error",
      message:"Пароль должен быть не меньше 6 символов",
    });
  }
  const nameRegex= /^[a-zA-Zа-яА-ЯёЁ\s-]+$/;
  if (!nameRegex.test(first_name)){
    return res.status(400).json({
      error:"validation_error",
      message:"Имя должно содержать только буквы, пробелы и дефисы",
    });
  }
  if (!nameRegex.test(last_name)){
    return res.status(400).json({
      error:"validation_error",
      message:"Имя должно содержать только буквы, пробелы и дефисы",
    });
  }

  const normalizeEmail = email.toLowerCase();
  const exists = users.find((u)=>u.email===normalizeEmail);
  if (exists){
    return res.status(400).json({
      error: "user_exists",
      message: "Пользователь с таким email уже существует",
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: nanoid(8),
    email: normalizeEmail,
    first_name: first_name,
    last_name: last_name,
    role: users.length===0?"admin" : "user",
    passwordHash,
  };
  users.push(user);

  return res.status(201).json({
    id: user.id,
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
  });
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Вход в систему
 *     description: Проверяет пароль и возвращает accessToken (JWT).
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, example: "ivan@mail.ru" }
 *               password: { type: string, example: "qwerty123" }
 *     responses:
 *       200:
 *         description: Успешный вход (JWT выдан)
 *       401:
 *         description: Неверные учётные данные
 */
router.post("/login", async (req, res) => {
  const email=req.body?.email?.trim() || "";
  const password=req.body?.password?.trim() || "";

  if (!email) {
    return res.status(400).json({
      error: "validation_error",
      message: "Email обязателен",
    });
  }
  if (!password) {
    return res.status(400).json({
      error: "validation_error",
      message: "Пароль обязателен",
    });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      error: "validation_error",
      message: "Некорректный формат email",
    });
  }
  const normalizedEmail = String(email).toLowerCase();
  const user = users.find((u) => u.email === normalizedEmail);
  if (!user) {
    return res.status(401).json({
      error: "invalid_credentials",
      message: "Неверный email или пароль",
    });
  }

  // 3) bcrypt.compare сравнивает “введённый пароль” с “хешем из хранилища”
  const ok = await bcrypt.compare(String(password), user.passwordHash);
  if (!ok) {
    return res.status(401).json({
      error: "invalid_credentials",
      message: "Неверный email или пароль",
    });
  }

  // 4) JWT — это токен, который клиент кладёт в заголовок:
  // Authorization: Bearer <token>
  //
  // payload (то что попадет в токен):
  // - sub (subject) = id пользователя
  // - email = для удобства
  //
  // expiresIn: "15m" — токен протухнет через 15 минут (токен с ограниченным сроком дейтсвия)
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  refreshTokens.add(refreshToken);

// JWT_SECRET - Это ключ подписи.

  return res.json({ accessToken, refreshToken });
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Возвращает текущего пользователя (по JWT)
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Пользователь
 *       401:
 *         description: Нет токена или токен невалиден
 */
router.get("/me", authMiddleware, (req, res) => {
  // authMiddleware уже проверил JWT и положил payload в req.user
  // req.user = { sub, email, iat, exp }
  const userId = req.user.sub;

  // В учебной версии ищем пользователя в памяти
  const user = users.find((u) => u.id === userId);
  if (!user) {
    return res.status(404).json({
      error: "user_not_found",
      message: "Пользователь не найден",
    });
  }

  // Возвращаем “профиль” 
  return res.json({
    id: user.id,
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
    role:user.role,
  });
});


/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Обновление пары токенов
 *     description: Принимает refresh-токен и возвращает новую пару токенов
 *     tags: [Auth]
 *     parameters:
 *       - in: header
 *         name: x-refresh-token
 *         schema: { type: string }
 *         description: Refresh-токен
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200:
 *         description: Новая пара токенов
 *       401:
 *         description: Невалидный refresh-токен
 */
router.post("/refresh", (req, res) => {
  const headerToken = req.headers["x-refresh-token"];
  const refreshToken = headerToken || req.body?.refreshToken;

  if (!refreshToken) {
    return res.status(400).json({
      error: "refresh_token_required",
      message: "Нужен refreshToken (в заголовке x-refresh-token или в теле запроса)",
    });
  }

  if (!refreshTokens.has(refreshToken)) {
    return res.status(401).json({
      error: "invalid_refresh_token",
      message: "Refresh-токен недействителен (не найден в хранилище)",
    });
  }

  try {
    const payload = jwt.verify(refreshToken, REFRESH_SECRET);
    const user = users.find((u) => u.id === payload.sub);
    
    if (!user) {
      return res.status(401).json({
        error: "user_not_found",
        message: "Пользователь не найден",
      });
    }

    // Ротация refresh-токена
    refreshTokens.delete(refreshToken);
    
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);
    
    refreshTokens.add(newRefreshToken);

    return res.json({ 
      accessToken: newAccessToken, 
      refreshToken: newRefreshToken 
    });
  } catch (err) {
    refreshTokens.delete(refreshToken);
    return res.status(401).json({
      error: "refresh_token_invalid_or_expired",
      message: "Refresh-токен недействителен или срок действия истёк",
    });
  }
});
module.exports = router;