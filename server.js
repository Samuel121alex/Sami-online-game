const express = require('express');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json());

let userWallets = { "12345678": 500 }; 
let activeTickets = {}; // { chosenNumber: telegramName }
let userIdsByNumber = {}; // { chosenNumber: userId }
let withdrawRequests = []; // Gaaffii qarshii baafachuu kaayyuu
let winningNumber = null;
let winnerName = "";

const ADMIN_ID = 99999999; // ID Telegram kee sirrii as galchi

app.get('/api/wallet/:userId', (req, res) => {
    res.json({ balance: userWallets[req.params.userId] || 0 });
});

// Admin wallet irratti deposit gochuuf
app.post('/api/admin/deposit', (req, res) => {
    const { adminId, userId, amount } = req.body;
    if (parseInt(adminId) !== ADMIN_ID) return res.status(403).json({ success: false });
    if (!userWallets[userId]) userWallets[userId] = 0;
    userWallets[userId] += parseInt(amount);
    res.json({ success: true, balance: userWallets[userId] });
});

app.get('/api/game/tickets', (req, res) => {
    res.json({ tickets: activeTickets });
});

// Tikkeettii bitachuu (Yoo 10 guute ofiin rotate ta'a)
app.post('/api/game/buy-ticket', (req, res) => {
    const { userId, chosenNumber, telegramName } = req.body;
    const entryFee = 50;

    if (activeTickets[chosenNumber]) return res.status(400).json({ success: false, message: "Lakkoofsi kun bitameera!" });
    if (!userWallets[userId] || userWallets[userId] < entryFee) return res.status(400).json({ success: false, message: "Qarshii gahaan wallet keerra hin jiru!" });

    // Haaraa jalqabuurra yoo ta'e data duraanii qulqulleessuuf
    if (Object.keys(activeTickets).length === 0) { winningNumber = null; winnerName = ""; }

    userWallets[userId] -= entryFee;
    activeTickets[chosenNumber] = telegramName; 
    userIdsByNumber[chosenNumber] = userId; 

    // 🔥 OFIIN ROTATE TA'UU: Hirmaattonni 10 yoo guutan battalumatti carraan ni ba'a!
    if (Object.keys(activeTickets).length === 10) {
        executeDraw();
    }

    res.json({ success: true, currentBalance: userWallets[userId] });
});

function executeDraw() {
    winningNumber = Math.floor(Math.random() * 10) + 1; // 1-10 gidduu baasa
    winnerName = activeTickets[winningNumber] || "Abbaan lakkoofsaa hin jiru";

    if (activeTickets[winningNumber]) {
        let winnerId = userIdsByNumber[winningNumber];
        userWallets[winnerId] += 300; // 🎰 Ofiin wallet irratti 300 ETB ida'uu
    }

    // Tikkeettii nama biraaf qulqulleessuuf (Sekondii 8 tursee)
    setTimeout(() => {
        activeTickets = {};
        userIdsByNumber = {};
    }, 8000);
}

// Qarshii Baafachuu (Withdrawal Request)
app.post('/api/game/withdraw', (req, res) => {
    const { userId, phone, amount, telegramName } = req.body;

    if (!userWallets[userId] || userWallets[userId] < amount) {
        return res.status(400).json({ success: false, message: "Qarshii wallet keerra jiru qofaa baasuu dandeessa!" });
    }

    // Wallet isaa irraa yeroodhaaf hir'isuu
    userWallets[userId] -= amount;

    // Gaaffii Admin bira deemu galmeessuu
    withdrawRequests.push({ userId, phone, amount, telegramName, status: "Pending" });
    console.log(`💸 Gaaffii Withdrawal: ${telegramName} (${phone}) ${amount} ETB baasuu gaafateera.`);

    res.json({ success: true });
});

// Admin list withdrawal gaafatamanii ilaaluuf
app.get('/api/admin/withdrawals', (req, res) => {
    res.json({ requests: withdrawRequests });
});

app.get('/api/game/status', (req, res) => {
    res.json({ winningNumber: winningNumber, winnerName: winnerName });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Sami Online Game Server on Port ${PORT}`));
