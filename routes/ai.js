const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { ensureAuthenticated } = require('../helpers/auth');
const {
  generateVideoIdeas,
  enhanceIdeaDescription,
  suggestTitles,
} = require('../services/ai');

// POST /ai/generate
// Generate video ideas for a given topic (returns JSON array)
router.post(
  '/generate',
  ensureAuthenticated,
  [
    body('topic')
      .trim()
      .notEmpty()
      .withMessage('Topic is required')
      .isLength({ max: 200 })
      .withMessage('Topic must be 200 characters or fewer'),
    body('count')
      .optional()
      .isInt({ min: 1, max: 12 })
      .withMessage('Count must be between 1 and 12'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { topic, count } = req.body;

    try {
      const ideas = await generateVideoIdeas(topic, parseInt(count) || 8);
      res.json({ ideas });
    } catch (err) {
      console.error('AI generate error:', err);
      res.status(500).json({ error: 'Failed to generate ideas. Please try again.' });
    }
  }
);

// POST /ai/enhance
// Stream an enhanced description via Server-Sent Events
router.post(
  '/enhance',
  ensureAuthenticated,
  [
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Title is required')
      .isLength({ max: 300 })
      .withMessage('Title must be 300 characters or fewer'),
    body('details')
      .optional()
      .isLength({ max: 2000 })
      .withMessage('Details must be 2000 characters or fewer'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, details } = req.body;

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    try {
      await enhanceIdeaDescription(title, details, res);
    } catch (err) {
      console.error('AI enhance error:', err);
      res.write(`data: ${JSON.stringify({ error: 'Failed to enhance idea.' })}\n\n`);
      res.end();
    }
  }
);

// POST /ai/titles
// Suggest alternative YouTube-optimized titles (returns JSON array)
router.post(
  '/titles',
  ensureAuthenticated,
  [
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Title is required')
      .isLength({ max: 300 })
      .withMessage('Title must be 300 characters or fewer'),
    body('details')
      .optional()
      .isLength({ max: 2000 })
      .withMessage('Details must be 2000 characters or fewer'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, details } = req.body;

    try {
      const titles = await suggestTitles(title, details);
      res.json({ titles });
    } catch (err) {
      console.error('AI titles error:', err);
      res.status(500).json({ error: 'Failed to suggest titles. Please try again.' });
    }
  }
);

module.exports = router;
