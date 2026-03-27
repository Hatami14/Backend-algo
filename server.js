const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
app.use(cors());
app.use(express.json());

// ==========================================
// KONFIGURASI DATABASE
// ==========================================
const dbConfig = {
  host: '127.0.0.1',
  port: 3606, // Sesuaikan port XAMPP Anda (3306 atau 3606)
  user: 'root',
  password: '',
  database: 'db_algo7'
};

// ==========================================
// 1. ENDPOINT SETTINGS (PENGATURAN)
// ==========================================
app.get('/api/settings', async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute('SELECT * FROM settings LIMIT 1');
    if (rows.length > 0) {
      res.json(rows[0]);
    } else {
      res.json({ app_name: 'Algo7', app_subtitle: 'Petualangan Algoritma!', app_logo: '', home_desc: '', materi_title: '', materi_subtitle: '', video_title: '', video_subtitle: '' });
    }
    await connection.end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.put('/api/settings', async (req, res) => {
  const { app_name, app_subtitle, app_logo, home_desc, materi_title, materi_subtitle, video_title, video_subtitle } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.execute(
      'UPDATE settings SET app_name=?, app_subtitle=?, app_logo=?, home_desc=?, materi_title=?, materi_subtitle=?, video_title=?, video_subtitle=? WHERE id=1',
      [app_name || '', app_subtitle || '', app_logo || '', home_desc || '', materi_title || '', materi_subtitle || '', video_title || '', video_subtitle || '']
    );
    res.json(req.body);
    await connection.end();
  } catch (error) { 
    res.status(500).json({ error: error.message }); 
  }
});

// ==========================================
// 2. ENDPOINT GAMES
// ==========================================
app.get('/api/games', async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute('SELECT * FROM games');
    const parsedRows = rows.map(row => {
      const parseJSON = (val) => { try { return typeof val === 'string' ? JSON.parse(val) : val; } catch (e) { return []; } };
      return {
        ...row,
        blocks: parseJSON(row.blocks),
        startPos: parseJSON(row.startPos),
        items: parseJSON(row.items),
        targets: parseJSON(row.targets),
        walls: parseJSON(row.walls),
        availableBlocks: parseJSON(row.availableBlocks)
      };
    });
    res.json(parsedRows);
    await connection.end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/games', async (req, res) => {
  const { title, type, mission, hint, score, blocks, gridSize, startPos, items, targets, walls, availableBlocks } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.execute(
      'INSERT INTO games (title, type, mission, hint, score, blocks, gridSize, startPos, items, targets, walls, availableBlocks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [title||'', type||'', mission||'', hint||'', score||10, JSON.stringify(blocks||[]), gridSize||4, JSON.stringify(startPos||null), JSON.stringify(items||[]), JSON.stringify(targets||[]), JSON.stringify(walls||[]), JSON.stringify(availableBlocks||[])]
    );
    res.json({ id: result.insertId, ...req.body });
    await connection.end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.put('/api/games/:id', async (req, res) => {
  const { title, type, mission, hint, score, blocks, gridSize, startPos, items, targets, walls, availableBlocks } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.execute(
      'UPDATE games SET title=?, type=?, mission=?, hint=?, score=?, blocks=?, gridSize=?, startPos=?, items=?, targets=?, walls=?, availableBlocks=? WHERE id=?',
      [title||'', type||'', mission||'', hint||'', score||10, JSON.stringify(blocks||[]), gridSize||4, JSON.stringify(startPos||null), JSON.stringify(items||[]), JSON.stringify(targets||[]), JSON.stringify(walls||[]), JSON.stringify(availableBlocks||[]), req.params.id]
    );
    res.json({ id: req.params.id, ...req.body });
    await connection.end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.delete('/api/games/:id', async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.execute('DELETE FROM games WHERE id = ?', [req.params.id]);
    res.json({ message: 'Deleted' });
    await connection.end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// ==========================================
// 3. ENDPOINT MATERI, VIDEO & LAINNYA
// ==========================================
const createBasicEndpoints = (tableName) => {
  app.get(`/api/${tableName}`, async (req, res) => {
    try {
      const connection = await mysql.createConnection(dbConfig);
      const [rows] = await connection.execute(`SELECT * FROM ${tableName}`);
      res.json(rows);
      await connection.end();
    } catch (error) { res.status(500).json({ error: error.message }); }
  });
  app.delete(`/api/${tableName}/:id`, async (req, res) => {
    try {
      const connection = await mysql.createConnection(dbConfig);
      await connection.execute(`DELETE FROM ${tableName} WHERE id=?`, [req.params.id]);
      res.json({ message: 'Deleted' });
      await connection.end();
    } catch (error) { res.status(500).json({ error: error.message }); }
  });
};

createBasicEndpoints('materi');
createBasicEndpoints('videos');
createBasicEndpoints('quizzes');
createBasicEndpoints('referensi');
createBasicEndpoints('teachers');
createBasicEndpoints('leaderboard');

app.get('/api/quiz-leaderboard', async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute('SELECT * FROM quiz_leaderboard');
    res.json(rows);
    await connection.end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Custom POST/PUT untuk Materi
app.post('/api/materi', async (req, res) => {
  const { title, content, image, link, audio, attachment } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.execute('INSERT INTO materi (title, content, image, link, audio, attachment) VALUES (?, ?, ?, ?, ?, ?)', [title||'', content||'', image||'', link||'', audio||'', attachment||'']);
    res.json({ id: result.insertId, ...req.body });
    await connection.end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});
app.put('/api/materi/:id', async (req, res) => {
  const { title, content, image, link, audio, attachment } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.execute('UPDATE materi SET title=?, content=?, image=?, link=?, audio=?, attachment=? WHERE id=?', [title||'', content||'', image||'', link||'', audio||'', attachment||'', req.params.id]);
    res.json({ id: req.params.id, ...req.body });
    await connection.end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Custom POST/PUT untuk Videos
app.post('/api/videos', async (req, res) => {
  const { title, url, description } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.execute('INSERT INTO videos (title, url, description) VALUES (?, ?, ?)', [title||'', url||'', description||'']);
    res.json({ id: result.insertId, ...req.body });
    await connection.end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});
app.put('/api/videos/:id', async (req, res) => {
  const { title, url, description } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.execute('UPDATE videos SET title=?, url=?, description=? WHERE id=?', [title||'', url||'', description||'', req.params.id]);
    res.json({ id: req.params.id, ...req.body });
    await connection.end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Custom POST/PUT untuk Quizzes (DITAMBAH TIME_LIMIT)
app.post('/api/quizzes', async (req, res) => {
  const { question, options, answer, time_limit } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.execute('INSERT INTO quizzes (question, options, answer, time_limit) VALUES (?, ?, ?, ?)', [question||'', JSON.stringify(options||[]), answer||0, time_limit||60]);
    res.json({ id: result.insertId, ...req.body });
    await connection.end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});
app.put('/api/quizzes/:id', async (req, res) => {
  const { question, options, answer, time_limit } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.execute('UPDATE quizzes SET question=?, options=?, answer=?, time_limit=? WHERE id=?', [question||'', JSON.stringify(options||[]), answer||0, time_limit||60, req.params.id]);
    res.json({ id: req.params.id, ...req.body });
    await connection.end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Custom POST Data Pustaka, Teacher & Leaderboard
app.post('/api/referensi', async (req, res) => {
    const { title, source, type } = req.body;
    try {
      const connection = await mysql.createConnection(dbConfig);
      const [result] = await connection.execute('INSERT INTO referensi (title, source, type) VALUES (?, ?, ?)', [title||'', source||'', type||'']);
      res.json({ id: result.insertId, ...req.body });
      await connection.end();
    } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/teachers', async (req, res) => {
    const { username, password, role } = req.body;
    try {
      const connection = await mysql.createConnection(dbConfig);
      const [result] = await connection.execute('INSERT INTO teachers (username, password, role) VALUES (?, ?, ?)', [username||'', password||'', role||'']);
      res.json({ id: result.insertId, ...req.body });
      await connection.end();
    } catch (error) { res.status(500).json({ error: error.message }); }
});
app.put('/api/teachers/:id', async (req, res) => {
    const { username, password, role } = req.body;
    try {
      const connection = await mysql.createConnection(dbConfig);
      await connection.execute('UPDATE teachers SET username=?, password=?, role=? WHERE id=?', [username||'', password||'', role||'', req.params.id]);
      res.json({ id: req.params.id, ...req.body });
      await connection.end();
    } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/leaderboard', async (req, res) => {
    const { name, className, score, date } = req.body;
    try {
      const connection = await mysql.createConnection(dbConfig);
      const [result] = await connection.execute('INSERT INTO leaderboard (name, className, score, date) VALUES (?, ?, ?, ?)', [name||'', className||'', score||0, date||'']);
      res.json({ id: result.insertId, ...req.body });
      await connection.end();
    } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/quiz-leaderboard', async (req, res) => {
    const { name, className, score, date } = req.body;
    try {
      const connection = await mysql.createConnection(dbConfig);
      const [result] = await connection.execute('INSERT INTO quiz_leaderboard (name, className, score, date) VALUES (?, ?, ?, ?)', [name||'', className||'', score||0, date||'']);
      res.json({ id: result.insertId, ...req.body });
      await connection.end();
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// Autentikasi Login
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute('SELECT * FROM teachers WHERE username = ? AND password = ?', [username, password]);
    if (rows.length > 0) res.json(rows[0]); else res.status(401).json({ message: 'Invalid credentials' });
    await connection.end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Menjalankan Server di Port 5000
app.listen(5000, () => {
  console.log('✅ Backend Jembatan MySQL berjalan sempurna di http://localhost:5000');
});