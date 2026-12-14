// HTML pages, built with plain template strings (no template engine needed).
const CATEGORIES = ['General', 'Study', 'Assignment', 'Exam', 'Personal'];

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function layout(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} | Student Notes</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <header class="navbar" id="navbar">
    <a href="/" class="brand" id="brand">Student Notes</a>
    <nav>
      <a href="/" id="nav-home">Home</a>
      <a href="/notes/new" id="nav-add">Add Note</a>
      <a href="/about" id="nav-about">About</a>
    </nav>
  </header>
  <main class="container">
${body}
  </main>
  <footer class="footer" id="footer">Student Notes &middot; CSC418 DevOps Assignment 3</footer>
</body>
</html>`;
}

const MESSAGES = {
  created: 'Note added successfully.',
  updated: 'Note updated successfully.',
  deleted: 'Note deleted successfully.',
};

function homePage({ notes, total, search, category, msg }) {
  const flash = MESSAGES[msg]
    ? `<div class="alert success" id="flash-message">${MESSAGES[msg]}</div>`
    : '';
  const options = CATEGORIES.map(
    (c) => `<option value="${c}" ${c === category ? 'selected' : ''}>${c}</option>`
  ).join('');

  const list = notes.length
    ? `<ul class="note-list" id="note-list">
${notes
  .map(
    (n) => `      <li class="note-item" data-id="${n.id}">
        <a class="note-title" href="/notes/${n.id}">${esc(n.title)}</a>
        <span class="badge note-category">${esc(n.category)}</span>
      </li>`
  )
  .join('\n')}
    </ul>`
    : `<p class="empty" id="empty-message">${
        search || category ? 'No notes match your search.' : 'No notes yet. Add your first note!'
      }</p>`;

  return layout(
    'Home',
    `    ${flash}
    <div class="page-head">
      <h1 id="page-heading">My Notes</h1>
      <span class="count" id="note-count">Total notes: ${total}</span>
    </div>
    <form class="search" id="search-form" method="get" action="/">
      <input type="text" id="search-input" name="search" placeholder="Search notes..." value="${esc(search)}">
      <select id="category-filter" name="category">
        <option value="">All categories</option>
        ${options}
      </select>
      <button type="submit" id="search-button" class="btn">Search</button>
      <a href="/" id="clear-search" class="btn secondary">Clear</a>
    </form>
    ${list}`
  );
}

function formPage({ mode, note = {}, errors = [] }) {
  const isEdit = mode === 'edit';
  const action = isEdit ? `/notes/${note.id}/edit` : '/notes';
  const heading = isEdit ? 'Edit Note' : 'Add Note';
  const errorBox = errors.length
    ? `<div class="alert error" id="error-box"><ul>${errors
        .map((e) => `<li class="error-item">${esc(e)}</li>`)
        .join('')}</ul></div>`
    : '';
  const options = CATEGORIES.map(
    (c) =>
      `<option value="${c}" ${c === (note.category || 'General') ? 'selected' : ''}>${c}</option>`
  ).join('');

  return layout(
    heading,
    `    <h1 id="page-heading">${heading}</h1>
    ${errorBox}
    <form id="note-form" method="post" action="${action}" class="card form">
      <label for="title">Title</label>
      <input type="text" id="title" name="title" value="${esc(note.title)}" placeholder="e.g. DevOps lecture 5">
      <label for="content">Content</label>
      <textarea id="content" name="content" rows="6" placeholder="Write your note here...">${esc(
        note.content
      )}</textarea>
      <label for="category">Category</label>
      <select id="category" name="category">${options}</select>
      <div class="actions">
        <button type="submit" id="save-button" class="btn">${isEdit ? 'Update Note' : 'Save Note'}</button>
        <a href="/" id="cancel-button" class="btn secondary">Cancel</a>
      </div>
    </form>`
  );
}

function detailPage(note, msg) {
  const created = new Date(note.created_at).toLocaleString('en-GB');
  const flash = MESSAGES[msg]
    ? `<div class="alert success" id="flash-message">${MESSAGES[msg]}</div>`
    : '';
  return layout(
    note.title,
    `    ${flash}
    <article class="card" id="note-detail">
      <h1 id="note-title">${esc(note.title)}</h1>
      <p class="meta"><span class="badge" id="note-category">${esc(note.category)}</span>
        <span id="note-date">Created: ${esc(created)}</span></p>
      <p class="content" id="note-content">${esc(note.content)}</p>
      <div class="actions">
        <a href="/notes/${note.id}/edit" id="edit-button" class="btn">Edit</a>
        <form method="post" action="/notes/${note.id}/delete" class="inline">
          <button type="submit" id="delete-button" class="btn danger">Delete</button>
        </form>
        <a href="/" id="back-button" class="btn secondary">Back</a>
      </div>
    </article>`
  );
}

function aboutPage() {
  return layout(
    'About',
    `    <h1 id="page-heading">About</h1>
    <div class="card" id="about-text">
      <p>Student Notes is a small web app for saving study notes.</p>
      <p>It is built with Node.js and Express, and it stores notes in a MySQL database.
      It runs in Docker containers and is tested with Selenium through a Jenkins pipeline.</p>
    </div>`
  );
}

function notFoundPage() {
  return layout(
    'Page Not Found',
    `    <h1 id="page-heading">404 - Page Not Found</h1>
    <p id="not-found-text">Sorry, the page you are looking for does not exist.</p>
    <a href="/" id="go-home" class="btn">Go to Home</a>`
  );
}

module.exports = { CATEGORIES, homePage, formPage, detailPage, aboutPage, notFoundPage };
