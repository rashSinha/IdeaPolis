const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const { ensureAuthenticated } = require('../helpers/auth');

// Load Idea Model
require('../models/Idea');
const Idea = mongoose.model('ideas');

// Idea Index Page
router.get('/', ensureAuthenticated, (req, res) => {
  Idea.find({ user: req.user.id })
    .sort({ date: 'desc' })
    .then(ideas => {
      res.render('ideas/index', { ideas });
    })
    .catch(err => {
      console.error('Error fetching ideas:', err);
      req.flash('error_msg', 'Could not load ideas');
      res.redirect('/');
    });
});

// Add Idea Form
router.get('/add', ensureAuthenticated, (req, res) => {
  res.render('ideas/add');
});

// Edit Idea Form
router.get('/edit/:id', ensureAuthenticated, (req, res) => {
  Idea.findOne({ _id: req.params.id })
    .then(idea => {
      if (!idea) {
        req.flash('error_msg', 'Idea not found');
        return res.redirect('/ideas');
      }
      if (idea.user !== req.user.id) {
        req.flash('error_msg', 'Not authorized');
        return res.redirect('/ideas');
      }
      res.render('ideas/edit', { idea });
    })
    .catch(err => {
      console.error('Error fetching idea for edit:', err);
      req.flash('error_msg', 'Could not load idea');
      res.redirect('/ideas');
    });
});

// Process Add Form
router.post('/', ensureAuthenticated, (req, res) => {
  const errors = [];

  if (!req.body.title) {
    errors.push({ text: 'Please add a title' });
  }
  if (!req.body.details) {
    errors.push({ text: 'Please add some details' });
  }

  if (errors.length > 0) {
    return res.render('ideas/add', {
      errors,
      title: req.body.title,
      details: req.body.details,
    });
  }

  new Idea({
    title: req.body.title,
    details: req.body.details,
    user: req.user.id,
  })
    .save()
    .then(() => {
      req.flash('success_msg', 'Video idea added');
      res.redirect('/ideas');
    })
    .catch(err => {
      console.error('Error saving idea:', err);
      req.flash('error_msg', 'Could not save idea');
      res.redirect('/ideas/add');
    });
});

// Edit Form Process
router.put('/:id', ensureAuthenticated, (req, res) => {
  Idea.findOne({ _id: req.params.id })
    .then(idea => {
      if (!idea) {
        req.flash('error_msg', 'Idea not found');
        return res.redirect('/ideas');
      }
      if (idea.user !== req.user.id) {
        req.flash('error_msg', 'Not authorized');
        return res.redirect('/ideas');
      }

      idea.title = req.body.title;
      idea.details = req.body.details;

      return idea.save().then(() => {
        req.flash('success_msg', 'Video idea updated');
        res.redirect('/ideas');
      });
    })
    .catch(err => {
      console.error('Error updating idea:', err);
      req.flash('error_msg', 'Could not update idea');
      res.redirect('/ideas');
    });
});

// Delete Idea
router.delete('/:id', ensureAuthenticated, (req, res) => {
  Idea.findOneAndDelete({ _id: req.params.id, user: req.user.id })
    .then(() => {
      req.flash('success_msg', 'Video idea removed');
      res.redirect('/ideas');
    })
    .catch(err => {
      console.error('Error deleting idea:', err);
      req.flash('error_msg', 'Could not delete idea');
      res.redirect('/ideas');
    });
});

module.exports = router;
