const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

app.use(express.static(__dirname));
app.get('/', (req, res) => { res.sendFile(path.join(__dirname, 'index.html')); });

const DEV_NICK = "keshaneironchik";
const db = new sqlite3.Database('./database.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (nick TEXT PRIMARY KEY, password TEXT, bio TEXT, avatar TEXT, crystals INTEGER DEFAULT 500, last_farm INTEGER DEFAULT 0, premium_until INTEGER DEFAULT 0)`);
  db.run(`CREATE TABLE IF NOT EXISTS chats (id TEXT PRIMARY KEY, type TEXT, name TEXT, owner TEXT, members TEXT, avatar TEXT)`);
  db.run(`CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, chat_id TEXT, sender TEXT, text TEXT, type TEXT, file_url TEXT, reply_to INTEGER, reactions TEXT, pinned INTEGER DEFAULT 0, ts INTEGER, forwarded_from TEXT)`);
  db.run(`CREATE TABLE IF NOT EXISTS user_gifts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_nick TEXT, gift_id TEXT, skin TEXT, ts INTEGER)`);
  db.run(`CREATE TABLE IF NOT EXISTS bots (nick TEXT PRIMARY KEY, owner TEXT, persona TEXT)`);
});

// ВСЕ ПОДАРКИ (с раскрасками)
const GIFTS = {
  "rose": { name: "🌹 Роза", price: 1, skins: ["Красная", "Черная", "Золотая"] },
  "heart": { name: "❤️ Сердечко", price: 10, skins: ["Красное", "Синее", "Неоновое"] },
  "like": { name: "👍 Лайк", price: 10, skins: ["Классика", "Золотой", "Светящийся"] },
  "candle": { name: "🕯 Свеча", price: 15, skins: ["Восковая", "Черная", "Огненная"] },
  "calendar": { name: "📅 Календарь", price: 20, skins: ["Настенный", "Карманный", "Электронный"] },
  "book": { name: "📕 Книга", price: 15, skins: ["Красная", "Синяя", "Старинная"] },
  "lipstick": { name: "💄 Помада", price: 25, skins: ["Красная", "Розовая", "Черная"] },
  "brain": { name: "🧠 Мозг", price: 30, skins: ["Обычный", "Светящийся", "Кибер"] },
  "eye": { name: "👁 Глаз", price: 45, skins: ["Обычный", "Красный", "Всевидящий"] },
  "tooth": { name: "🦷 Зуб", price: 15, skins: ["Белый", "Золотой", "Кристальный"] },
  "hat": { name: "🎩 Шляпа", price: 50, skins: ["Черная", "Белая", "Фиолетовая"] },
  "phone": { name: "📱 Телефон", price: 50, skins: ["Черный", "Белый", "Золотой"] },
  "camera": { name: "📷 Камера", price: 15, skins: ["Ретро", "Цифровая", "Неон"] },
  "antenna": { name: "📡 Антенна", price: 40, skins: ["Серая", "Красная", "Космическая"] },
  "printer": { name: "🖨 Принтер", price: 50, skins: ["Офисный", "3D", "Ретро"] },
  "virus": { name: "🦠 Вирус", price: 75, skins: ["Зеленый", "Красный", "Цифровой"] },
  "key": { name: "🔑 Ключ", price: 80, skins: ["Золотой", "Серебряный", "Ржавый"] },
  "bear": { name: "🧸 Мишка", price: 15, skins: ["Классика", "Панда", "Кибер"] },
  "lock": { name: "🔐 Замок", price: 50, skins: ["Стальной", "Золотой", "Древний"] },
  "pencil": { name: "✏️ Карандаш", price: 75, skins: ["Обычный", "Цветной", "Вечный"] },
  "scissors": { name: "✂️ Ножницы", price: 50, skins: ["Стальные", "Золотые", "Кровавые"] },
  "pill": { name: "💊 Таблетка", price: 5, skins: ["Белая", "Красная", "Синяя"] },
  "money": { name: "💵 Деньги", price: 65, skins: ["Доллары", "Евро", "Крипта"] },
  "heart2": { name: "💝 Сердечко", price: 10, skins: ["Розовое", "Золотое", "Блестящее"] },
  "thermometer": { name: "🌡 Градусник", price: 75, skins: ["Ртутный", "Цифровой", "Космический"] },
  "coin": { name: "🪙 Монетка", price: 100, skins: ["Золотая", "Серебряная", "Древняя"] },
  "alarm": { name: "⏰ Будильник", price: 105, skins: ["Классика", "Цифровой", "Ретро"] },
  "disc": { name: "💿 Диск", price: 50, skins: ["CD", "DVD", "Винил"] },
  "harmonica": { name: "🪗 Гармошка", price: 10, skins: ["Классика", "Золотая", "Джаз"] },
  "trophy": { name: "🏆 Кубок", price: 150, skins: ["Золотой", "Серебряный", "Алмазный"] },
  "beer": { name: "🍾 Пиво", price: 50, skins: ["Светлое", "Темное", "Зеленое"] },
  "cake": { name: "🎂 Торт", price: 100, skins: ["Праздничный", "Шоколадный", "Светящийся"] },
  "rainbow": { name: "🌈 Радуга", price: 67, skins: ["Яркая", "Пастельная", "Неон"] },
  "tree": { name: "🎄 Ёлка", price: 50, skins: ["Классика", "Белая", "Неон"] },
  "popper": { name: "🎉 Хлопушка", price: 10, skins: ["Золотая", "Красная", "Конфетти"] },
  "gift": { name: "🎁 Подарок", price: 25, skins: ["Красный", "Синий", "Золотой"] },
  "candy": { name: "🍬 Конфета", price: 100, skins: ["Леденец", "Мятная", "Космическая"] },
  "pizza": { name: "🍕 Пицца", price: 35, skins: ["Пепперони", "Маргарита", "4 Сыра"] },
  "clover": { name: "🍀 Клевер", price: 100, skins: ["Зеленый", "Золотой", "Кристальный"] },
  "bouquet": { name: "💐 Букет", price: 50, skins: ["Весенний", "Осенний", "Неоновый"] },
  "mushroom": { name: "🍄 Мухомор", price: 30, skins: ["Красный", "Синий", "Светящийся"] },
  "cloud": { name: "☁️ Тучка", price: 50, skins: ["Белая", "Грозовая", "Розовая"] },
  "sushi": { name: "🍣 Суши", price: 30, skins: ["Лосось", "Угорь", "Икра"] },
  "web": { name: "🕸 Паутина", price: 25, skins: ["Обычная", "Огненная", "Ледяная"] },
  "chocolate": { name: "🍫 Шоколадка", price: 25, skins: ["Молочный", "Темный", "Белый"] },
  "cigarette": { name: "🚬 Сигарета", price: 20, skins: ["Обычная", "Ментол", "Красная"] },
  "umbrella": { name: "🌂 Зонтик", price: 10, skins: ["Обычный", "Прозрачный", "Радужный"] },
  "rocket": { name: "🚀 Ракета", price: 10, skins: ["Классика", "Золотая", "Темная"] },
  "crown": { name: "👑 Корона", price: 15, skins: ["Золотая", "Серебряная", "Алмазная"] }
};

const botBrain = [
  { keys: ["привет", "хай"], reply: "Привет! Я Neuron Guide. Чем помочь?" },
  { keys: ["подарок"], reply: "Зайди в магазин (кнопка 🎁) и выбери подарок!" },
  { keys: ["звонок"], reply: "Нажми на 📞 в шапке чата." }
];

io.on('connection', (socket) => {
  socket.on('auth', ({ nick, password, isRegister }) => {
    if (!nick || nick.length < 3) return socket.emit('error', 'Ник от 3 символов');
    if (!password || password.length < 4) return socket.emit('error', 'Пароль от 4 символов');
    const nickLower = nick.toLowerCase();
    
    db.get(`SELECT * FROM users WHERE nick = ?`, [nickLower], (err, row) => {
      if (isRegister) {
        if (row) return socket.emit('error', 'Ник занят');
        db.run(`INSERT INTO users (nick, password, bio) VALUES (?, ?, 'Привет!')`, [nickLower, password]);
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

  socket.on('farm_crystals', () => {
    db.get(`SELECT last_farm FROM users WHERE nick = ?`, [socket.nick], (err, row) => {
      const now = Date.now();
      if (now - row.last_farm < 120000) return socket.emit('farm_error', "Подожди 2 минуты!");
      const reward = Math.floor(Math.random() * 20) + 5;
      db.run(`UPDATE users SET crystals = crystals + ?, last_farm = ? WHERE nick = ?`, [reward, now, socket.nick]);
      socket.emit('farm_success', reward);
    });
  });

  socket.on('search_users', (query) => {
    db.all(`SELECT nick, bio FROM users WHERE nick LIKE ? AND nick != ?`, [`%${query}%`, socket.nick], (err, rows) => {
      socket.emit('search_results', rows || []);
    });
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

  socket.on('buy_gift', ({ to, giftId, skin }) => {
    const gift = GIFTS[giftId];
    if (!gift) return;
    const price = gift.price * (skin === "Золотой" || skin === "Золотая" ? 2 : skin === "Неоновый" || skin === "Неон" ? 3 : 1);
    db.get(`SELECT crystals FROM users WHERE nick = ?`, [socket.nick], (err, row) => {
      if (row.crystals < price) return socket.emit('error', 'Мало кристаллов!');
      db.run(`UPDATE users SET crystals = crystals - ? WHERE nick = ?`, [price, socket.nick]);
      db.run(`INSERT INTO user_gifts (user_nick, gift_id, skin, ts) VALUES (?, ?, ?, ?)`, [to, giftId, skin, Date.now()]);
      const giftMsg = JSON.stringify({ id: giftId, name: gift.name, skin: skin });
      const chatId = [socket.nick, to].sort().join('_');
      db.run(`INSERT INTO messages (chat_id, sender, text, type, ts) VALUES (?, ?, ?, 'gift', ?)`, [chatId, socket.nick, giftMsg, Date.now()]);
      io.to(chatId).emit('new_message', { id: Date.now(), chat_id: chatId, sender: socket.nick, text: giftMsg, type: 'gift', ts: Date.now() });
      socket.emit('gift_bought');
    });
  });

  socket.on('create_group', (name) => {
    const id = `grp_${Date.now()}`;
    db.run(`INSERT INTO chats (id, type, name, owner, members) VALUES (?, 'group', ?, ?, ?)`, [id, name, socket.nick, socket.nick]);
    socket.emit('chat_created');
  });

  socket.on('create_channel', (name) => {
    const id = `chan_${Date.now()}`;
    db.run(`INSERT INTO chats (id, type, name, owner, members) VALUES (?, 'channel', ?, ?, ?)`, [id, name, socket.nick, socket.nick]);
    socket.emit('chat_created');
  });

  socket.on('create_bot', ({ name, persona }) => {
    const botNick = name.toLowerCase().replace(/\s+/g, '_') + "_bot";
    db.run(`INSERT OR IGNORE INTO users (nick, password, bio) VALUES (?, 'bot', 'Я бот!')`, [botNick]);
    db.run(`INSERT OR IGNORE INTO bots (nick, owner, persona) VALUES (?, ?, ?)`, [botNick, socket.nick, persona]);
    const chatId = `bot_${botNick}`;
    db.run(`INSERT OR IGNORE INTO chats (id, type, name, owner, members) VALUES (?, 'bot', ?, ?, ?)`, [chatId, name, socket.nick, socket.nick]);
    socket.emit('bot_created');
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

  socket.on('send_message', ({ chatId, text, type, reply_to }) => {
    if (!socket.nick) return;
    db.run(`INSERT INTO messages (chat_id, sender, text, type, reply_to, ts) VALUES (?, ?, ?, ?, ?, ?)`, 
      [chatId, socket.nick, text || '', type, reply_to || null, Date.now()], function() {
        io.to(chatId).emit('new_message', { id: this.lastID, chat_id: chatId, sender: socket.nick, text, type, reply_to, ts: Date.now() });
        
        if (chatId.includes("_bot")) {
          const botNick = chatId.replace("bot_", "");
          db.get(`SELECT persona FROM bots WHERE nick = ?`, [botNick], (err, bot) => {
            if (bot && text) {
              setTimeout(() => {
                let reply = `Я бот с характером: ${bot.persona}. Вы сказали: ${text}`;
                db.run(`INSERT INTO messages (chat_id, sender, text, type, ts) VALUES (?, ?, ?, 'text', ?)`, [chatId, botNick, reply, Date.now()]);
                io.to(chatId).emit('new_message', { id: Date.now(), chat_id: chatId, sender: botNick, text: reply, type: 'text', ts: Date.now() });
              }, 1000);
            }
          });
        }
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

  socket.on('call_user', ({ to, offer }) => io.emit('incoming_call', { from: socket.nick, offer }));
  socket.on('answer_call', ({ to, answer }) => io.emit('call_answered', { answer }));
  socket.on('ice_candidate', ({ candidate }) => io.emit('ice_candidate', { candidate }));
  socket.on('end_call', () => io.emit('call_ended'));
});

const port = process.env.PORT || 3000;
http.listen(port, () => console.log('Сервер запущен на ' + port));
