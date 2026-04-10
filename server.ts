import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';
import multer from 'multer';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const PORT = 3000;

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Multer setup for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

async function initDb() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'image_vault',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  // Create tables if they don't exist (MySQL Syntax)
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(255) UNIQUE,
      password VARCHAR(255)
    )
  `);
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS categories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      userId INT,
      name VARCHAR(255) NOT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS images (
      id INT AUTO_INCREMENT PRIMARY KEY,
      userId INT,
      categoryId INT,
      url TEXT,
      name TEXT,
      type ENUM('local', 'link'),
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(categoryId) REFERENCES categories(id) ON DELETE SET NULL,
      INDEX (userId),
      INDEX (categoryId)
    )
  `);
 

  return pool;
}

async function startServer() {
  const db = await initDb();
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.use(cookieParser());
  app.use('/uploads', express.static(uploadsDir));

  // Auth Middleware
  const authenticateToken = (req: any, res: any, next: any) => {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.status(403).json({ error: 'Forbidden' });
      req.user = user;
      next();
    });
  };

  // Auth Routes
  app.post('/api/signup', async (req, res, next) => {
    const { email, password } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      await db.execute('INSERT INTO users (email, password) VALUES (?, ?)', [email, hashedPassword]);
      res.status(201).json({ message: 'User created' });
    } catch (error: any) {
      res.status(400).json({ error: 'User already exists or DB error' });
    }
  });

  app.post('/api/login', async (req, res, next) => {
   const { email, password } = req.body;
    try {
      const [rows]: any = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
      const user = rows[0];
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
      res.cookie('token', token, { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 24 * 60 * 60 * 1000 });
      res.json({ user: { id: user.id, email: user.email } });
    } catch (error) {
      res.status(500).json({ error: 'Login failed' });
    }
  });

  app.post('/api/logout', (req, res) => {
    res.clearCookie('token', {
      httpOnly: true,
      secure: true,
      sameSite: 'none'
    });
    res.json({ message: 'Logged out' });
  });

  app.get('/api/me', authenticateToken, (req: any, res) => {
    res.json({ user: req.user });
  });

  // Image Routes
  app.post('/api/images/upload', authenticateToken, upload.array('images'), async (req: any, res) => {
    const userId = req.user.id;
    const files = req.files as Express.Multer.File[];
    const links = req.body.links ? JSON.parse(req.body.links) : [];
    const categoryId = req.body.categoryId || null;
  
    const connection = await db.getConnection();
    await connection.beginTransaction();
    try {
      for (const file of files) {
        await connection.execute('INSERT INTO images (userId, categoryId, url, name, type) VALUES (?, ?, ?, ?, ?)', 
        [userId, categoryId, `/uploads/${file.filename}`, file.originalname, 'local']);
      }
      for (const link of links) {
        await connection.execute('INSERT INTO images (userId, categoryId, url, name, type) VALUES (?, ?, ?, ?, ?)', 
          [userId, categoryId, link, link.split('/').pop() || 'Link', 'link']);
      }
      await connection.commit();
      res.status(201).json({ message: 'Images saved' });
    } catch (err) {
      await connection.rollback();
      res.status(500).json({ error: 'Upload failed' });
    } finally {
      connection.release();
    }
  });

  app.get('/api/images', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const search = req.query.search || '';
      const categoryId = req.query.categoryId || null;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;
      let sql = `
        SELECT i.*, c.name as categoryName 
        FROM images i 
        LEFT JOIN categories c ON i.categoryId = c.id 
        WHERE i.userId = ? AND (i.name LIKE ? OR i.url LIKE ?)
      `;
      const params: any[] = [userId, `%${search}%`, `%${search}%`];
      if (categoryId) {
        sql += ' AND i.categoryId = ?';
        params.push(categoryId);
      }

      sql += ' ORDER BY i.createdAt DESC LIMIT ? OFFSET ?';
      params.push(limit.toString(), offset.toString());

      const [countRows]: any = await db.execute(
        'SELECT COUNT(*) as total FROM images WHERE userId = ? AND (name LIKE ? OR url LIKE ?)',
        [userId, `%${search}%`, `%${search}%`]
      );
      const total = countRows[0].total;

      const [images]: any = await db.execute(sql, params);

      res.json({ images, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch images' });
    }
  });

  app.delete('/api/images', authenticateToken, async (req: any, res) => {
    const userId = req.user.id;
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ error: 'Invalid IDs' });

    try {
      const placeholders = ids.map(() => '?').join(',');
      await db.execute(`DELETE FROM images WHERE userId = ? AND id IN (${placeholders})`, [userId, ...ids]);
      res.json({ message: 'Images deleted' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete images' });
    }
  });
  app.get('/api/categories', authenticateToken, async (req: any, res) => {
    try {
      const [categories] = await db.execute('SELECT * FROM categories WHERE userId = ? ORDER BY name ASC', [req.user.id]);
      res.json({ categories });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch categories' });
    }
  });
  
  app.post('/api/categories', authenticateToken, async (req: any, res) => {
    try {
      const { name } = req.body;
      const [result]: any = await db.execute('INSERT INTO categories (userId, name) VALUES (?, ?)', [req.user.id, name]);
      res.status(201).json({ id: result.insertId, name });
    } catch (error) {
      res.status(500).json({ error: 'Failed to create category' });
    }
  });

  app.delete('/api/categories/:id', authenticateToken, async (req: any, res) => {
    try {
      await db.execute('DELETE FROM categories WHERE id = ? AND userId = ?', [req.params.id, req.user.id]);
      res.json({ message: 'Category deleted' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete category' });
    }
  });  
  // Global Error Handler
  app.use((err: any, req: any, res: any, next: any) => {
    console.error('Unhandled Error:', err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal Server Error'
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
  //this will connect server daily
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
