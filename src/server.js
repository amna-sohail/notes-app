const path = require('path');
const express = require('express');
const db = require('./db');
const views = require('./views');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Checks the form and returns a list of error messages (empty list = valid).
function validate({ title, content, category }) {
  const errors = [];
  if (!title) errors.push('Title is required.');
  else if (title.length > 100) errors.push('Title must be 100 characters or less.');
  if (!content) errors.push('Content is required.');
  if (!views.CATEGORIES.includes(category)) errors.push('Please choose a valid category.');
  return errors;
}

function readForm(body) {
  return {
    title: (body.title || '').trim(),
    content: (body.content || '').trim(),
    category: body.category || 'General',
  };
}

// Used by the Jenkins pipeline to know when the app (and database) is ready.
app.get('/health', async (req, res) => {
  try {
    await db.ping();
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});

app.get('/', async (req, res) => {
  const search = (req.query.search || '').trim();
  const category = views.CATEGORIES.includes(req.query.category) ? req.query.category : '';
  const notes = await db.listNotes({ search, category });
  const total = await db.countNotes();
  res.send(views.homePage({ notes, total, search, category, msg: req.query.msg }));
});

app.get('/about', (req, res) => res.send(views.aboutPage()));

app.get('/notes/new', (req, res) => res.send(views.formPage({ mode: 'new' })));

app.post('/notes', async (req, res) => {
  const note = readForm(req.body);
  const errors = validate(note);
  if (errors.length) return res.status(400).send(views.formPage({ mode: 'new', note, errors }));
  await db.createNote(note);
  res.redirect('/?msg=created');
});

async function findNote(req, res) {
  const id = Number(req.params.id);
  const note = Number.isInteger(id) ? await db.getNote(id) : undefined;
  if (!note) res.status(404).send(views.notFoundPage());
  return note;
}

app.get('/notes/:id', async (req, res) => {
  const note = await findNote(req, res);
  if (note) res.send(views.detailPage(note, req.query.msg));
});

app.get('/notes/:id/edit', async (req, res) => {
  const note = await findNote(req, res);
  if (note) res.send(views.formPage({ mode: 'edit', note }));
});

app.post('/notes/:id/edit', async (req, res) => {
  const existing = await findNote(req, res);
  if (!existing) return;
  const note = { ...readForm(req.body), id: existing.id };
  const errors = validate(note);
  if (errors.length) return res.status(400).send(views.formPage({ mode: 'edit', note, errors }));
  await db.updateNote(existing.id, note);
  res.redirect(`/notes/${existing.id}?msg=updated`);
});

app.post('/notes/:id/delete', async (req, res) => {
  const note = await findNote(req, res);
  if (!note) return;
  await db.deleteNote(note.id);
  res.redirect('/?msg=deleted');
});

app.use((req, res) => res.status(404).send(views.notFoundPage()));

db.init()
  .then(() => {
    app.listen(PORT, () => console.log(`Student Notes running on port ${PORT}`));
  })
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
