const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const fs = require('fs');

app.use(express.static(__dirname));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
if (!fs.existsSync('./uploads')) fs.mkdirSync('./uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Ошибка' });
  res.json({ url: '/uploads/' + req.file.filename });
});

app.get('/', (req, res) => { res.sendFile(path.join(__dirname, 'index.html')); });

const db = new sqlite3.Database('./database.db');
db.serialize(() => {
  // Убрали дефолтные 500 кристаллов
  db.run(`CREATE TABLE IF NOT EXISTS users (nick TEXT PRIMARY KEY, password TEXT, bio TEXT, avatar TEXT, crystals INTEGER DEFAULT 0, last_farm INTEGER DEFAULT 0)`);
  db.run(`CREATE TABLE IF NOT EXISTS chats (id TEXT PRIMARY KEY, type TEXT, name TEXT, owner TEXT, members TEXT)`);
  db.run(`CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, chat_id TEXT, sender TEXT, text TEXT, type TEXT, file_url TEXT, reply_to INTEGER, reactions TEXT, pinned INTEGER DEFAULT 0, ts INTEGER)`);
  db.run(`CREATE TABLE IF NOT EXISTS user_gifts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_nick TEXT, gift_id TEXT, skin TEXT, ts INTEGER)`);
});

// Все подарки со скинами
const GIFTS = {
  "rose": { name: "🌹 Роза", price: 10, skins: [{ name: "Красная", price: 5 }, { name: "Черная", price: 10 }, { name: "Золотая", price: 20 }] },
  "heart": { name: "❤️ Сердечко", price: 15, skins: [{ name: "Красное", price: 10 }, { name: "Синее", price: 15 }, { name: "Неоновое", price: 30 }] },
  "like": { name: "👍 Лайк", price: 15, skins: [{ name: "Классика", price: 10 }, { name: "Золотой", price: 20 }, { name: "Светящийся", price: 30 }] },
  "candle": { name: "🕯 Свеча", price: 20, skins: [{ name: "Восковая", price: 10 }, { name: "Черная", price: 20 }, { name: "Огненная", price: 40 }] },
  "calendar": { name: "📅 Календарь", price: 25, skins: [{ name: "Настенный", price: 15 }, { name: "Карманный", price: 25 }, { name: "Электронный", price: 45 }] },
  "book": { name: "📕 Книга", price: 20, skins: [{ name: "Красная", price: 15 }, { name: "Синяя", price: 25 }, { name: "Старинная", price: 40 }] },
  "lipstick": { name: "💄 Помада", price: 30, skins: [{ name: "Красная", price: 20 }, { name: "Розовая", price: 30 }, { name: "Черная", price: 50 }] },
  "brain": { name: "🧠 Мозг", price: 40, skins: [{ name: "Обычный", price: 20 }, { name: "Светящийся", price: 50 }, { name: "Кибер", price: 70 }] },
  "eye": { name: "👁 Глаз", price: 50, skins: [{ name: "Обычный", price: 30 }, { name: "Красный", price: 60 }, { name: "Всевидящий", price: 90 }] },
  "tooth": { name: "🦷 Зуб", price: 20, skins: [{ name: "Белый", price: 10 }, { name: "Золотой", price: 30 }, { name: "Кристальный", price: 50 }] },
  "hat": { name: "🎩 Шляпа", price: 60, skins: [{ name: "Черная", price: 30 }, { name: "Белая", price: 50 }, { name: "Фиолетовая", price: 80 }] },
  "phone": { name: "📱 Телефон", price: 60, skins: [{ name: "Черный", price: 30 }, { name: "Белый", price: 50 }, { name: "Золотой", price: 90 }] },
  "camera": { name: "📷 Камера", price: 20, skins: [{ name: "Ретро", price: 15 }, { name: "Цифровая", price: 30 }, { name: "Неон", price: 50 }] },
  "antenna": { name: "📡 Антенна", price: 50, skins: [{ name: "Серая", price: 25 }, { name: "Красная", price: 45 }, { name: "Космическая", price: 80 }] },
  "printer": { name: "🖨 Принтер", price: 60, skins: [{ name: "Офисный", price: 30 }, { name: "3D", price: 60 }, { name: "Ретро", price: 90 }] },
  "virus": { name: "🦠 Вирус", price: 80, skins: [{ name: "Зеленый", price: 40 }, { name: "Красный", price: 70 }, { name: "Цифровой", price: 120 }] },
  "key": { name: "🔑 Ключ", price: 90, skins: [{ name: "Золотой", price: 50 }, { name: "Серебряный", price: 80 }, { name: "Ржавый", price: 120 }] },
  "bear": { name: "🧸 Мишка", price: 25, skins: [{ name: "Классика", price: 15 }, { name: "Панда", price: 40 }, { name: "Кибер", price: 60 }] },
  "lock": { name: "🔐 Замок", price: 60, skins: [{ name: "Стальной", price: 30 }, { name: "Золотой", price: 60 }, { name: "Древний", price: 100 }] },
  "pencil": { name: "✏️ Карандаш", price: 80, skins: [{ name: "Обычный", price: 40 }, { name: "Цветной", price: 80 }, { name: "Вечный", price: 130 }] },
  "scissors": { name: "✂️ Ножницы", price: 60, skins: [{ name: "Стальные", price: 30 }, { name: "Золотые", price: 60 }, { name: "Кровавые", price: 100 }] },
  "pill": { name: "💊 Таблетка", price: 10, skins: [{ name: "Белая", price: 5 }, { name: "Красная", price: 15 }, { name: "Синяя", price: 30 }] },
  "money": { name: "💵 Деньги", price: 70, skins: [{ name: "Доллары", price: 40 }, { name: "Евро", price: 80 }, { name: "Крипта", price: 120 }] },
  "heart2": { name: "💝 Сердечко", price: 15, skins: [{ name: "Розовое", price: 10 }, { name: "Золотое", price: 30 }, { name: "Блестящее", price: 50 }] },
  "thermometer": { name: "🌡 Градусник", price: 80, skins: [{ name: "Ртутный", price: 40 }, { name: "Цифровой", price: 80 }, { name: "Космический", price: 130 }] },
  "coin": { name: "🪙 Монетка", price: 110, skins: [{ name: "Золотая", price: 60 }, { name: "Серебряная", price: 100 }, { name: "Древняя", price: 160 }] },
  "alarm": { name: "⏰ Будильник", price: 120, skins: [{ name: "Классика", price: 60 }, { name: "Цифровой", price: 120 }, { name: "Ретро", price: 180 }] },
  "disc": { name: "💿 Диск", price: 60, skins: [{ name: "CD", price: 30 }, { name: "DVD", price: 60 }, { name: "Винил", price: 100 }] },
  "harmonica": { name: "🪗 Гармошка", price: 15, skins: [{ name: "Классика", price: 10 }, { name: "Золотая", price: 25 }, { name: "Джаз", price: 40 }] },
  "trophy": { name: "🏆 Кубок", price: 160, skins: [{ name: "Золотой", price: 80 }, { name: "Серебряный", price: 150 }, { name: "Алмазный", price: 250 }] },
  "beer": { name: "🍾 Пиво", price: 60, skins: [{ name: "Светлое", price: 30 }, { name: "Темное", price: 60 }, { name: "Зеленое", price: 90 }] },
  "cake": { name: "🎂 Торт", price: 110, skins: [{ name: "Праздничный", price: 60 }, { name: "Шоколадный", price: 120 }, { name: "Светящийся", price: 180 }] },
  "rainbow": { name: "🌈 Радуга", price: 70, skins: [{ name: "Яркая", price: 40 }, { name: "Пастельная", price: 80 }, { name: "Неон", price: 120 }] },
  "tree": { name: "🎄 Ёлка", price: 60, skins: [{ name: "Классика", price: 30 }, { name: "Белая", price: 60 }, { name: "Неон", price: 100 }] },
  "popper": { name: "🎉 Хлопушка", price: 15, skins: [{ name: "Золотая", price: 10 }, { name: "Красная", price: 20 }, { name: "Конфетти", price: 30 }] },
  "gift": { name: "🎁 Подарок", price: 30, skins: [{ name: "Красный", price: 20 }, { name: "Синий", price: 40 }, { name: "Золотой", price: 60 }] },
  "candy": { name: "🍬 Конфета", price: 110, skins: [{ name: "Леденец", price: 60 }, { name: "Мятная", price: 120 }, { name: "Космическая", price: 180 }] },
  "pizza": { name: "🍕 Пицца", price: 40, skins: [{ name: "Пепперони", price: 20 }, { name: "Маргарита", price: 40 }, { name: "4 Сыра", price: 70 }] },
  "clover": { name: "🍀 Клевер", price: 110, skins: [{ name: "Зеленый", price: 60 }, { name: "Золотой", price: 120 }, { name: "Кристальный", price: 180 }] },
  "bouquet": { name: "💐 Букет", price: 60, skins: [{ name: "Весенний", price: 30 }, { name: "Осенний", price: 60 }, { name: "Неоновый", price: 100 }] },
  "mushroom": { name: "🍄 Мухомор", price: 40, skins: [{ name: "Красный", price: 20 }, { name: "Синий", price: 40 }, { name: "Светящийся", price: 70 }] },
  "cloud": { name: "☁️ Тучка", price: 60, skins: [{ name: "Белая", price: 30 }, { name: "Грозовая", price: 60 }, { name: "Розовая", price: 100 }] },
  "sushi": { name: "🍣 Суши", price: 40, skins: [{ name: "Лосось", price: 20 }, { name: "Угорь", price: 40 }, { name: "Икра", price: 70 }] },
  "web": { name: "🕸 Паутина", price: 35, skins: [{ name: "Обычная", price: 20 }, { name: "Огненная", price: 40 }, { name: "Ледяная", price: 60 }] },
  "chocolate": { name: "🍫 Шоколадка", price: 35, skins: [{ name: "Молочный", price: 20 }, { name: "Темный", price: 40 }, { name: "Белый", price: 60 }] },
  "cigarette": { name: "🚬 Сигарета", price: 30, skins: [{ name: "Обычная", price: 15 }, { name: "Ментол", price: 30 }, { name: "Красная", price: 50 }] },
  "umbrella": { name: "🌂 Зонтик", price: 20, skins: [{ name: "Обычный", price: 10 }, { name: "Прозрачный", price: 20 }, { name: "Радужный", price: 40 }] },
  "rocket": { name: "🚀 Ракета", price: 20, skins: [{ name: "Классика", price: 10 }, { name: "Золотая", price: 25 }, { name: "Темная", price: 40 }] },
  "crown": { name: "👑 Корона", price: 25, skins: [{ name: "Золотая", price: 15 }, { name: "Серебряная", price: 30 }, { name: "Алмазная", price: 50 }] }
};

io.on('connection', (socket) => {
  socket.on('auth', ({ nick, password, isRegister }) => {
    if (!nick || nick.length < 3) return socket.emit('error', 'Ник от 3 символов');
    if (!password || password.length < 4) return socket.emit('error', 'Пароль от 4 символов');
    const nickLower = nick.toLowerCase();
    
    db.get(`SELECT * FROM users WHERE nick = ?`, [nickLower], (err, row) => {
      if (isRegister) {
        if (row) return socket.emit('error', 'Ник занят');
        // 0 кристаллов при регистрации
        db.run(`INSERT INTO users (nick, password, bio, crystals) VALUES (?, ?, 'Привет!', 0)`, [nickLower, password]);
        socket.nick = nickLower;
        socket.emit('logged_in', nickLower);
        const botChatId = `bot_${nickLower}`;
        db.run(`INSERT INTO chats (id, type, name, owner, members) VALUES (?, 'bot', 'Neuron Guide', 'system', ?)`, [botChatId, nickLower]);
        db.run(`INSERT INTO messages (chat_id, sender, text, type, ts) VALUES (?, 'Neuron Guide', 'Привет! Я Neuron Guide.', 'text', ?)`, [botChatId, Date.now()]);
      } else {
        if (!row) return socket.emit('error', 'Не найден');
        if (row.password !== password) return socket.emit('error', 'Неверный пароль');
        socket.nick = nickLower;
        socket.emit('logged_in', nickLower);
      }
    });
  });

  // Фарм через мини-игру
  socket.on('farm_crystals', (amount) => {
    if (!socket.nick) return;
    db.run(`UPDATE users SET crystals = crystals + ? WHERE nick = ?`, [amount, socket.nick]);
    socket.emit('farm_success', amount);
  });

  socket.on('get_profile', (nick) => {
    db.get(`SELECT nick, crystals, avatar, bio FROM users WHERE nick = ?`, [nick], (err, user) => {
      db.all(`SELECT gift_id, skin FROM user_gifts WHERE user_nick = ?`, [nick], (err, gifts) => {
        socket.emit('profile_data', { user, gifts, allGifts: GIFTS });
      });
    });
  });

  socket.on('update_profile', ({ avatar, bio }) => {
    db.run(`UPDATE users SET avatar = ?, bio = ? WHERE nick = ?`, [avatar, bio, socket.nick]);
    socket.emit('profile_updated');
  });

  socket.on('buy_gift', ({ to, giftId, skinName }) => {
    const gift = GIFTS[giftId];
    if (!gift) return;
    
    let totalPrice = gift.price;
    if (skinName) {
      const skin = gift.skins.find(s => s.name === skinName);
      if (!skin) return;
      totalPrice += skin.price;
    }
    
    db.get(`SELECT crystals FROM users WHERE nick = ?`, [socket.nick], (err, row) => {
      if (row.crystals < totalPrice) return socket.emit('error', 'Мало кристаллов!');
      db.run(`UPDATE users SET crystals = crystals - ? WHERE nick = ?`, [totalPrice, socket.nick]);
      db.run(`INSERT INTO user_gifts (user_nick, gift_id, skin, ts) VALUES (?, ?, ?, ?)`, [to, giftId, skinName || 'Обычный', Date.now()]);
      
      const giftMsg = JSON.stringify({ id: giftId, name: gift.name, skin: skinName });
      const chatId = [socket.nick, to].sort().join('_');
      db.run(`INSERT INTO messages (chat_id, sender, text, type, ts) VALUES (?, ?, ?, 'gift', ?)`, [chatId, socket.nick, giftMsg, Date.now()]);
      io.to(chatId).emit('new_message', { id: Date.now(), chat_id: chatId, sender: socket.nick, text: giftMsg, type: 'gift', ts: Date.now() });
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

  socket.on('send_message', ({ chatId, text, type, file_url }) => {
    if (!socket.nick) return;
    db.run(`INSERT INTO messages (chat_id, sender, text, type, file_url, ts) VALUES (?, ?, ?, ?, ?, ?)`, 
      [chatId, socket.nick, text || '', type, file_url || '', Date.now()], function() {
        io.to(chatId).emit('new_message', { id: this.lastID, chat_id: chatId, sender: socket.nick, text, type, file_url, ts: Date.now() });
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
});

const port = process.env.PORT || 3000;
http.listen(port, () => console.log('Сервер запущен на ' + port));
