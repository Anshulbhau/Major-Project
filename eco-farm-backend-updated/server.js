require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const auth = require('./middleware/auth');

// routers
const itemsRouter = require('./routes/items');
const traceRouter = require('./routes/trace');
const profilesRouter = require('./routes/profiles');
const rolesRouter = require('./routes/roles');
const productsRouter = require('./routes/products');
const eventsRouter = require('./routes/events');
const chainRouter = require('./routes/chain');

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// public product listing and read (products route contains public GETs)
app.use('/api/products', productsRouter);

// Protected routes requiring auth
app.use('/api/profiles', auth.requireAuth, profilesRouter);
app.use('/api/roles', auth.requireAuth, rolesRouter);
app.use('/api/events', auth.requireAuth, eventsRouter);

// legacy items/trace (kept for compatibility)
app.use('/api/items', auth.requireAuth, itemsRouter);
app.use('/api/trace', auth.requireAuth, traceRouter);
// Blockchain explorer (public)
app.use('/api/chain', chainRouter);

app.get('/session', auth.requireAuth, (req, res) => {
  res.json({ user: req.user });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=> console.log(`Server started on port ${PORT}`));
