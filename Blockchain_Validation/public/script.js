let chain = [];

async function calculateHash(b) {
    const s = JSON.stringify([
        b.index, b.timestamp, b.data,
        b.sender, b.receiver, b.amount,
        b.nonce, b.previousHash
    ]);

    const bytes = new TextEncoder().encode(s);
    const hash = await crypto.subtle.digest("SHA-256", bytes);

    return Array.from(new Uint8Array(hash))
        .map(x => x.toString(16).padStart(2, "0"))
        .join("");
}

async function createGenesis() {
    let b = {
        index: 0,
        timestamp: new Date().toISOString(),
        data: "Genesis Block",
        sender: "System",
        receiver: "System",
        amount: 0,
        nonce: 0,
        previousHash: "0".repeat(64)
    };

    b.hash = await calculateHash(b);
    chain.push(b);
    display();
}

async function validateBlock(b, prev) {
    if (!b.data || !b.sender || !b.receiver ||
        !b.timestamp || !b.previousHash || !b.hash)
        return false;

    if (!Number.isFinite(b.amount) || b.amount < 0 ||
        !Number.isInteger(b.nonce) || b.nonce < 0)
        return false;

    if (prev) {
        if (b.index !== prev.index + 1)
            return false;

        if (b.previousHash !== prev.hash)
            return false;
    } else if (b.index !== 0 ||
               b.previousHash !== "0".repeat(64)) {
        return false;
    }

    return b.hash === await calculateHash(b);
}

document.getElementById("blockForm").onsubmit =
async function(e) {
    e.preventDefault();

    let prev = chain[chain.length - 1];

    let b = {
        index: prev.index + 1,
        timestamp: new Date().toISOString(),
        data: document.getElementById("data").value.trim(),
        sender: document.getElementById("sender").value.trim(),
        receiver: document.getElementById("receiver").value.trim(),
        amount: Number(document.getElementById("amount").value),
        nonce: Number(document.getElementById("nonce").value),
        previousHash: prev.hash
    };

    b.hash = await calculateHash(b);

    if (await validateBlock(b, prev)) {
        chain.push(b);
        showResult("Block added successfully", "green");
        display();
        this.reset();
    } else {
        showResult("Invalid Block", "red");
    }
};

async function validateBlockchain() {
    for (let i = 0; i < chain.length; i++) {
        if (!await validateBlock(chain[i], chain[i - 1])) {
            showResult("Invalid Block at index " + i, "red");
            return;
        }
    }

    showResult("Blockchain is VALID", "green");
}

function showResult(msg, color) {
    let r = document.getElementById("result");
    r.textContent = msg;
    r.style.color = color;
}

function display() {
    let div = document.getElementById("blocks");
    div.innerHTML = "";

    chain.forEach(b => {
        let box = document.createElement("pre");
        box.className = "block";
        box.textContent = JSON.stringify(b, null, 2);
        div.appendChild(box);
    });
}

createGenesis();