import express from 'express';
import { tursoClient } from '../db.js';
import { authenticateToken } from '../auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Generate unique ID
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Get all memos for current user
router.get('/', async (req, res) => {
  try {
    const result = await tursoClient.execute({
      sql: `SELECT * FROM memos WHERE user_id = ? ORDER BY updated_at DESC`,
      args: [req.userId],
    });

    const memos = result.rows.map(row => ({
      id: row.id,
      userId: row.user_id,
      title: row.title,
      content: row.content,
      isDeleted: row.is_deleted === 1,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    res.json(memos);
  } catch (error) {
    console.error('Get memos error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// Create memo
router.post('/', async (req, res) => {
  try {
    const { title, content } = req.body;
    const now = Date.now();
    const memoId = generateId();

    await tursoClient.execute({
      sql: `INSERT INTO memos (id, user_id, title, content, is_deleted, created_at, updated_at)
            VALUES (?, ?, ?, ?, 0, ?, ?)`,
      args: [memoId, req.userId, title || '无标题', content || '', now, now],
    });

    const memo = {
      id: memoId,
      userId: req.userId,
      title: title || '无标题',
      content: content || '',
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    };

    res.status(201).json(memo);
  } catch (error) {
    console.error('Create memo error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// Update memo
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content } = req.body;
    const now = Date.now();

    // Check if memo belongs to current user
    const checkResult = await tursoClient.execute({
      sql: 'SELECT id FROM memos WHERE id = ? AND user_id = ?',
      args: [id, req.userId],
    });

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: '备忘录不存在' });
    }

    await tursoClient.execute({
      sql: `UPDATE memos SET title = ?, content = ?, updated_at = ? WHERE id = ? AND user_id = ?`,
      args: [title || '无标题', content || '', now, id, req.userId],
    });

    res.json({ message: '更新成功' });
  } catch (error) {
    console.error('Update memo error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// Delete memo (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const now = Date.now();

    // Check if memo belongs to current user
    const checkResult = await tursoClient.execute({
      sql: 'SELECT id FROM memos WHERE id = ? AND user_id = ?',
      args: [id, req.userId],
    });

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: '备忘录不存在' });
    }

    await tursoClient.execute({
      sql: 'UPDATE memos SET is_deleted = 1, updated_at = ? WHERE id = ? AND user_id = ?',
      args: [now, id, req.userId],
    });

    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('Delete memo error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// Restore memo
router.post('/:id/restore', async (req, res) => {
  try {
    const { id } = req.params;
    const now = Date.now();

    // Check if memo belongs to current user
    const checkResult = await tursoClient.execute({
      sql: 'SELECT id FROM memos WHERE id = ? AND user_id = ?',
      args: [id, req.userId],
    });

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: '备忘录不存在' });
    }

    await tursoClient.execute({
      sql: 'UPDATE memos SET is_deleted = 0, updated_at = ? WHERE id = ? AND user_id = ?',
      args: [now, id, req.userId],
    });

    res.json({ message: '恢复成功' });
  } catch (error) {
    console.error('Restore memo error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// Permanently delete memo
router.delete('/:id/permanent', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if memo belongs to current user
    const checkResult = await tursoClient.execute({
      sql: 'SELECT id FROM memos WHERE id = ? AND user_id = ?',
      args: [id, req.userId],
    });

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: '备忘录不存在' });
    }

    await tursoClient.execute({
      sql: 'DELETE FROM memos WHERE id = ? AND user_id = ?',
      args: [id, req.userId],
    });

    res.json({ message: '永久删除成功' });
  } catch (error) {
    console.error('Permanent delete memo error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// Empty trash
router.post('/empty-trash', async (req, res) => {
  try {
    await tursoClient.execute({
      sql: 'DELETE FROM memos WHERE is_deleted = 1 AND user_id = ?',
      args: [req.userId],
    });

    res.json({ message: '清空成功' });
  } catch (error) {
    console.error('Empty trash error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

export default router;
