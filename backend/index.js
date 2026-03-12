const dns = require('dns').promises;   
dns.setServers(['8.8.8.8', '1.1.1.1']);


const { error } = require('console');
const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Design schema for Book (as per exam requirements)
const bookSchema = new mongoose.Schema({
    title: { type: String, required: true },
    author: { type: String, required: true },
    isbn: { type: String, required: true, unique: true },
    genre: { type: String, required: true },
    publisher: { type: String, required: true },
    publicationYear: { type: Number },
    totalCopies: { type: Number, required: true, min: 1 },
    availableCopies: { type: Number },
    shelfLocation: { type: String },
    bookType: { type: String, enum: ['Reference', 'Circulating'] },
    status: { type: String, default: 'Available', enum: ['Available', 'Checked Out'] }
});

const Book = mongoose.model('Book', bookSchema);

app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
.then(() => console.log('MongoDB connected'))
.catch(err => console.error('MongoDB connection error:', err));

// POST /books - Add a new book
app.post('/books', async (req, res) => {
    try {
        // Set availableCopies = totalCopies if not provided
        const bookData = { ...req.body };
        if (!bookData.availableCopies) {
            bookData.availableCopies = bookData.totalCopies || 0;
        }
        const newBook = new Book(bookData);
        await newBook.save();
        res.status(201).json({ message: 'Book added successfully', book: newBook });
    } catch (err) {
        res.status(400).json({ error: err.message });
    } 
});

// GET /books - Get all book records
app.get('/books', async (req, res) => {
    try {
        const books = await Book.find();
        res.status(200).json(books);
    } catch (err) {
        res.status(500).json({ error: 'Internal server error' });
    } 
});

// GET /books/:id - Get book by ID
app.get('/books/:id', async (req, res) => {
    try {
        const book = await Book.findById(req.params.id);
        if (!book) {
            return res.status(404).json({ error: 'Book not found' });
        }
        res.status(200).json(book);
    } catch (err) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /books/:id - Update book details
app.put('/books/:id', async (req, res) => {
    try {
        const result = await Book.updateOne({ _id: req.params.id }, req.body);
        if (result.modifiedCount === 0) {
            return res.status(404).json({ error: 'Book not found or no changes made' });
        } 
        res.status(200).json({ message: 'Book updated successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /books/:id - Delete book record
app.delete('/books/:id', async (req, res) => {
    try {
        const result = await Book.deleteOne({ _id: req.params.id });
        if (result.deletedCount === 0) {
            return res.status(404).json({ error: 'Book not found' });
        }
        res.status(200).json({ message: 'Book deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /books/search?title=xyz - Search book by title (or author as per case study)
app.get('/books/search', async (req, res) => {
    try {
        const { title, author } = req.query;
        const filter = {};
        if (title) filter.title = { $regex: title, $options: 'i' };
        if (author) filter.author = { $regex: author, $options: 'i' };
        
        if (Object.keys(filter).length === 0) {
            return res.status(400).json({ error: 'Provide title or author for search' });
        }
        
        const books = await Book.find(filter);
        res.status(200).json(books);
    } catch (err) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Error handling middleware (as required in exam)
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Server Error' });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});