const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const multer = require('multer');
const fs = require('fs');

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

app.use(express.static(__dirname));
app.use('/uploads', express.static(uploadDir));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + '_' + file.originalname.replace(/[^\w.]/g, '_'))
});
const upload = multer({ storage });

app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Нет файла' });
  res.json({ url: '/uploads/' + req.file.filename });
});

app.get('/', (req, res) => { res.sendFile(path.join(__dirname, 'index.html')); });

const db = new sqlite3.Database('./database.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (nick TEXT PRIMARY KEY, password TEXT, bio TEXT, avatar TEXT, crystals INTEGER DEFAULT 500, last_farm INTEGER DEFAULT 0)`);
  db.run(`CREATE TABLE IF NOT EXISTS chats (id TEXT PRIMARY KEY, type TEXT, name TEXT, owner TEXT, members TEXT)`);
  db.run(`CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, chat_id TEXT, sender TEXT, text TEXT, type TEXT, reply_to INTEGER, reactions TEXT, pinned INTEGER DEFAULT 0, ts INTEGER)`);
  db.run(`CREATE TABLE IF NOT EXISTS user_gifts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_nick TEXT, gift_id TEXT, skin TEXT, ts INTEGER)`);
});

const GIFTS = {
  "rose": { name: "🌹 Роза", price: 1, skins: [{ name: "Красная", price: 5 }, { name: "Черная", price: 10 }, { name: "Золотая", price: 20 }] },
  "heart": { name: "❤️ Сердечко", price: 10, skins: [{ name: "Красное", price: 15 }, { name: "Синее", price: 20 }, { name: "Неоновое", price: 30 }] },
  "like": { name: "👍 Лайк", price: 10, skins: [{ name: "Классика", price: 15 }, { name: "Золотой", price: 20 }, { name: "Светящийся", price: 30 }] },
  "candle": { name: "🕯 Свеча", price: 15, skins: [{ name: "Восковая", price: 20 }, { name: "Черная", price: 25 }, { name: "Огненная", price: 40 }] },
  "calendar": { name: "📅 Календарь", price: 20, skins: [{ name: "Настенный", price: 25 }, { name: "Карманный", price: 30 }, { name: "Электронный", price: 45 }] },
  "book": { name: "📕 Книга", price: 15, skins: [{ name: "Красная", price: 20 }, { name: "Синяя", price: 25 }, { name: "Старинная", price: 40 }] },
  "lipstick": { name: "💄 Помада", price: 25, skins: [{ name: "Красная", price: 30 }, { name: "Розовая", price: 35 }, { name: "Черная", price: 50 }] },
  "brain": { name: "🧠 Мозг", price: 30, skins: [{ name: "Обычный", price: 35 }, { name: "Светящийся", price: 50 }, { name: "Кибер", price: 70 }] },
  "eye": { name: "👁 Глаз", price: 45, skins: [{ name: "Обычный", price: 50 }, { name: "Красный", price: 65 }, { name: "Всевидящий", price: 90 }] },
  "tooth": { name: "🦷 Зуб", price: 15, skins: [{ name: "Белый", price: 20 }, { name: "Золотой", price: 30 }, { name: "Кристальный", price: 50 }] },
  "hat": { name: "🎩 Шляпа", price: 50, skins: [{ name: "Черная", price: 60 }, { name: "Белая", price: 70 }, { name: "Фиолетовая", price: 90 }] },
  "phone": { name: "📱 Телефон", price: 50, skins: [{ name: "Черный", price: 60 }, { name: "Белый", price: 70 }, { name: "Золотой", price: 90 }] },
  "camera": { name: "📷 Камера", price: 15, skins: [{ name: "Ретро", price: 20 }, { name: "Цифровая", price: 30 }, { name: "Неон", price: 50 }] },
  "antenna": { name: "📡 Антенна", price: 40, skins: [{ name: "Серая", price: 45 }, { name: "Красная", price: 55 }, { name: "Космическая", price: 80 }] },
  "printer": { name: "🖨 Принтер", price: 50, skins: [{ name: "Офисный", price: 55 }, { name: "3D", price: 70 }, { name: "Ретро", price: 90 }] },
  "virus": { name: "🦠 Вирус", price: 75, skins: [{ name: "Зеленый", price: 85 }, { name: "Красный", price: 100 }, { name: "Цифровой", price: 120 }] },
  "key": { name: "🔑 Ключ", price: 80, skins: [{ name: "Золотой", price: 90 }, { name: "Серебряный", price: 100 }, { name: "Ржавый", price: 120 }] },
  "bear": { name: "🧸 Мишка", price: 15, skins: [{ name: "Классика", price: 20 }, { name: "Панда", price: 30 }, { name: "Кибер", price: 50 }] },
  "lock": { name: "🔐 Замок", price: 50, skins: [{ name: "Стальной", price: 60 }, { name: "Золотой", price: 80 }, { name: "Древний", price: 100 }] },
  "pencil": { name: "✏️ Карандаш", price: 75, skins: [{ name: "Обычный", price: 80 }, { name: "Цветной", price: 100 }, { name: "Вечный", price: 130 }] },
  "scissors": { name: "✂️ Ножницы", price: 50, skins: [{ name: "Стальные", price: 60 }, { name: "Золотые", price: 80 }, { name: "Кровавые", price: 100 }] },
  "pill": { name: "💊 Таблетка", price: 5, skins: [{ name: "Белая", price: 10 }, { name: "Красная", price: 15 }, { name: "Синяя", price: 20 }] },
  "money": { name: "💵 Деньги", price: 65, skins: [{ name: "Доллары", price: 75 }, { name: "Евро", price: 85 }, { name: "Крипта", price: 110 }] },
  "heart2": { name: "💝 Сердечко", price: 10, skins: [{ name: "Розовое", price: 15 }, { name: "Золотое", price: 25 }, { name: "Блестящее", price: 40 }] },
  "thermometer": { name: "🌡 Градусник", price: 75, skins: [{ name: "Ртутный", price: 85 }, { name: "Цифровой", price: 100 }, { name: "Космический", price: 130 }] },
  "coin": { name: "🪙 Монетка", price: 100, skins: [{ name: "Золотая", price: 120 }, { name: "Серебряная", price: 140 }, { name: "Древняя", price: 160 }] },
  "alarm": { name: "⏰ Будильник", price: 105, skins: [{ name: "Классика", price: 115 }, { name: "Цифровой", price: 130 }, { name: "Ретро", price: 150 }] },
  "disc": { name: "💿 Диск", price: 50, skins: [{ name: "CD", price: 60 }, { name: "DVD", price: 70 }, { name: "Винил", price: 90 }] },
  "harmonica": { name: "🪗 Гармошка", price: 10, skins: [{ name: "Классика", price: 15 }, { name: "Золотая", price: 25 }, { name: "Джаз", price: 40 }] },
  "trophy": { name: "🏆 Кубок", price: 150, skins: [{ name: "Золотой", price: 170 }, { name: "Серебряный", price: 190 }, { name: "Алмазный", price: 220 }] },
  "beer": { name: "🍾 Пиво", price: 50, skins: [{ name: "Светлое", price: 60 }, { name: "Темное", price: 70 }, { name: "Зеленое", price: 90 }] },
  "cake": { name: "🎂 Торт", price: 100, skins: [{ name: "Праздничный", price: 120 }, { name: "Шоколадный", price: 140 }, { name: "Светящийся", price: 170 }] },
  "rainbow": { name: "🌈 Радуга", price: 67, skins: [{ name: "Яркая", price: 80 }, { name: "Пастельная", price: 95 }, { name: "Неон", price: 120 }] },
  "tree": { name: "🎄 Ёлка", price: 50, skins: [{ name: "Классика", price: 60 }, { name: "Белая", price: 80 }, { name: "Неон", price: 100 }] },
  "popper": { name: "🎉 Хлопушка", price: 10, skins: [{ name: "Золотая", price: 15 }, { name: "Красная", price: 20 }, { name: "Конфетти", price: 30 }] },
  "gift": { name: "🎁 Подарок", price: 25, skins: [{ name: "Красный", price: 30 }, { name: "Синий", price: 40 }, { name: "Золотой", price: 60 }] },
  "candy": { name: "🍬 Конфета", price: 100, skins: [{ name: "Леденец", price: 120 }, { name: "Мятная", price: 140 }, { name: "Космическая", price: 170 }] },
  "pizza": { name: "🍕 Пицца", price: 35, skins: [{ name: "Пепперони", price: 45 }, { name: "Маргарита", price: 55 }, { name: "4 Сыра", price: 70 }] },
  "clover": { name: "🍀 Клевер", price: 100, skins: [{ name: "Зеленый", price: 120 }, { name: "Золотой", price: 140 }, { name: "Кристальный", price: 170 }] },
  "bouquet": { name: "💐 Букет", price: 50, skins: [{ name: "Весенний", price: 60 }, { name: "Осенний", price: 80 }, { name: "Неоновый", price: 100 }] },
  "mushroom": { name: "🍄 Мухомор", price: 30, skins: [{ name: "Красный", price: 40 }, { name: "Синий", price: 50 }, { name: "Светящийся", price: 70 }] },
  "cloud": { name: "☁️ Тучка", price: 50, skins: [{ name: "Белая", price: 60 }, { name: "Грозовая", price: 80 }, { name: "Розовая", price: 100 }] },
  "sushi": { name: "🍣 Суши", price: 30, skins: [{ name: "Лосось", price: 40 }, { name: "Угорь", price: 50 }, { name: "Икра", price: 70 }] },
  "web": { name: "🕸 Паутина", price: 25, skins: [{ name: "Обычная", price: 35 }, { name: "Огненная", price: 45 }, { name: "Ледяная", price: 60 }] },
  "chocolate": { name: "🍫 Шоколадка", price: 25, skins: [{ name: "Молочный", price: 35 }, { name: "Темный", price: 45 }, { name: "Белый", price: 60 }] },
  "cigarette": { name: "🚬 Сигарета", price: 20, skins: [{ name: "Обычная", price: 25 }, { name: "Ментол", price: 35 }, { name: "Красная", price: 45 }] },
  "umbrella": { name: "🌂 Зонтик", price: 10, skins: [{ name: "Обычный", price: 15 }, { name: "Прозрачный", price: 25 }, { name: "Радужный", price: 40 }] },
  "rocket": { name: "🚀 Ракета", price: 10, skins: [{ name: "Классика", price: 15 }, { name: "Золотая", price: 25 }, { name: "Темная", price: 40 }] },
  "crown": { name: "👑 Корона", price: 15, skins: [{ name: "Золотая", price: 20 }, { name: "Серебряная", price: 30 }, { name: "Алмазная", price: 50 }] }
};

io.on('connection', (socket) => {
  socket.on('auth', async ({ nick, password, isRegister }) => {
    if (!nick || nick.length < 3) return socket.emit('error', 'Ник от 3 символов');
    if (!password || password.length < 4) return socket.emit('error', 'Пароль от 4 символов');
    const nickLower = nick.toLowerCase();
    
    db.get(`SELECT * FROM users WHERE nick = ?`, [nickLower], async (err, row) => {
      if (isRegister) {
        if (row) return socket.emit('error', 'Ник занят');
        const hash = await bcrypt.hash(password, 10);
        db.run(`INSERT INTO users (nick, password, bio) VALUES (?, ?, 'Привет!')`, [nickLower, hash]);
        socket.nick = nickLower;
        socket.emit('logged_in', nickLower);
        const botChatId = `bot_${nickLower}`;
        db.run(`INSERT INTO chats (id, type, name, owner, members) VALUES (?, 'bot', 'Neuron Guide', 'system', ?)`, [botChatId, nickLower]);
        db.run(`INSERT INTO messages (chat_id, sender, text, type, ts) VALUES (?, 'Neuron Guide', 'Привет! Я Neuron Guide.', 'text', ?)`, [botChatId, Date.now()]);
      } else {
        if (!row) return socket.emit('error', 'Не найден');
        const match = await bcrypt.compare(password, row.password);
        if (!match) return socket.emit('error', 'Неверный пароль');
        socket.nick = nickLower;
        socket.emit('logged_in', nickLower);
      }
    });
  });

  socket.on('search_users', (query) => {
    if (!socket.nick) return;
    db.all(`SELECT nick FROM users WHERE nick LIKE ? AND nick != ?`, [`%${query}%`, socket.nick], (err, rows) => {
      socket.emit('search_results', rows || []);
    });
  });

  socket.on('create_chat', ({ type, name, target }) => {
    if (!socket.nick) return;
    let id = type === 'group' ? `grp_${Date.now()}` : `user_${[socket.nick, target].sort().join('_')}`;
    let members = type === 'chat' ? `${socket.nick},${target}` : socket.nick;
    db.run(`INSERT OR IGNORE INTO chats (id, type, name, owner, members) VALUES (?, ?, ?, ?, ?)`, [id, type, name, socket.nick, members], () => {
      socket.emit('chat_created');
    });
  });

  socket.on('farm_crystals', () => {
    db.get(`SELECT last_farm FROM users WHERE nick = ?`, [socket.nick], (err, row) => {
      if (!row) return;
      const now = Date.now();
      if (now - row.last_farm < 120000) return socket.emit('farm_error', "Подожди 2 минуты!");
      const reward = Math.floor(Math.random() * 20) + 5;
      db.run(`UPDATE users SET crystals = crystals + ?, last_farm = ? WHERE nick = ?`, [reward, now, socket.nick]);
      socket.emit('farm_success', reward);
    });
  });

  socket.on('get_profile', (nick) => {
    db.get(`SELECT nick, crystals, avatar FROM users WHERE nick = ?`, [nick], (err, user) => {
      if (!user) return;
      db.all(`SELECT gift_id, skin FROM user_gifts WHERE user_nick = ?`, [nick], (err, gifts) => {
        socket.emit('profile_data', { user, gifts, allGifts: GIFTS });
      });
    });
  });

  socket.on('update_profile', ({ avatar }) => {
    db.run(`UPDATE users SET avatar = ? WHERE nick = ?`, [avatar, socket.nick]);
    socket.emit('profile_updated');
  });

  socket.on('buy_gift', ({ to, giftId, skinName }) => {
    const gift = GIFTS[giftId];
    if (!gift) return;
    let totalPrice = gift.price;
    if (skinName) {
      const skin = gift.skins.find(s => s.name === skinName);
      if (!skin) return socket.emit('error', 'Скин не найден');
      totalPrice += skin.price;
    }
    db.get(`SELECT crystals FROM users WHERE nick = ?`, [socket.nick], (err, row) => {
      if (!row || row.crystals < totalPrice) return socket.emit('error', 'Мало кристаллов!');
      db.run(`UPDATE users SET crystals = crystals - ? WHERE nick = ?`, [totalPrice, socket.nick]);
      db.run(`INSERT INTO user_gifts (user_nick, gift_id, skin, ts) VALUES (?, ?, ?, ?)`, [to, giftId, skinName || 'Обычный', Date.now()]);
      
      const giftMsg = JSON.stringify({ id: giftId, name: gift.name, skin: skinName });
      const chatId = [socket.nick, to].sort().join('_');
      db.run(`INSERT INTO messages (chat_id, sender, text, type, ts) VALUES (?, ?, ?, 'gift', ?)`, [chatId, socket.nick, giftMsg, Date.now()], function() {
        io.to(chatId).emit('new_message', { id: this.lastID, chat_id: chatId, sender: socket.nick, text: giftMsg, type: 'gift', ts: Date.now() });
      });
      socket.emit('gift_bought');
    });
  });

  socket.on('get_chats', () => {
    db.all(`SELECT * FROM chats WHERE owner = ? OR members LIKE ?`, [socket.nick, `%${socket.nick}%`], (err, rows) => {
      const favorites = { id: `fav_${socket.nick}`, type: 'fav', name: 'Избранное', members: socket.nick };
      socket.emit('chats_list', [favorites, ...(rows || [])]);
    });
  });

  socket.on('join_chat', (chatId) => {
    socket.join(chatId);
    db.all(`SELECT * FROM messages WHERE chat_id = ? ORDER BY ts ASC`, [chatId], (err, rows) => { socket.emit('messages_history', rows || []); });
  });

  socket.on('send_message', ({ chatId, text, type }) => {
    if (!socket.nick) return;
    db.run(`INSERT INTO messages (chat_id, sender, text, type, ts) VALUES (?, ?, ?, ?, ?)`, 
      [chatId, socket.nick, text || '', type, Date.now()], function() {
        io.to(chatId).emit('new_message', { id: this.lastID, chat_id: chatId, sender: socket.nick, text, type, ts: Date.now() });
      });
  });

  socket.on('add_reaction', ({ chatId, msgId, reaction }) => {
    db.get(`SELECT reactions FROM messages WHERE id = ?`, [msgId], (err, row) => {
      let reactions = row.reactions ? JSON.parse(row.reactions) : {};
      reactions[socket.nick] = reaction;
      db.run(`UPDATE messages SET reactions = ? WHERE id = ?`, [JSON.stringify(reactions), msgId]);
      io.to(chatId).emit('message_reaction', { msgId, reactions });
    });
  });

  socket.on('delete_message', ({ chatId, msgId }) => {
    db.run(`DELETE FROM messages WHERE id = ?`, [msgId]);
    io.to(chatId).emit('message_deleted', msgId);
  });

  socket.on('pin_message', ({ chatId, msgId }) => {
    db.run(`UPDATE messages SET pinned = 0 WHERE chat_id = ?`, [chatId]);
    db.run(`UPDATE messages SET pinned = 1 WHERE id = ?`, [msgId]);
    io.to(chatId).emit('message_pinned', msgId);
  });

  // ЗВОНКИ
  socket.on('call_user', ({ to, offer }) => io.emit('incoming_call', { from: socket.nick, offer }));
  socket.on('answer_call', ({ to, answer }) => io.emit('call_answered', { answer }));
  socket.on('ice_candidate', ({ candidate }) => io.emit('ice_candidate', { candidate }));
  socket.on('end_call', () => io.emit('call_ended'));
});

const port = process.env.PORT || 3000;
http.listen(port, '0.0.0.0', () => console.log('Сервер запущен на ' + port));
