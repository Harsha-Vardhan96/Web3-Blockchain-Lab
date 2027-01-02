let chain = [];
let history = [];

async function sha256(data) {
    const bytes = new TextEncoder().encode(data);
    const hash = await crypto.subtle.digest("SHA-256", bytes);

    return Array.from(new Uint8Array(hash))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");
}

async function calculateHash(b) {
    return await sha256(JSON.stringify([
        b.index,
        b.timestamp,
        b.data,
        b.previousHash,
        b.difficulty,
        b.nonce
    ]));
}

async function createGenesis() {
    let b = {
        index: 0,
        timestamp: new Date().toISOString(),
        data: "Genesis Block",
        previousHash: "0".repeat(64),
        difficulty: 0,
        nonce: 0
    };

    b.hash = await calculateHash(b);
    chain.push(b);

    displayBlockchain();
    setBusy(false);
}

// Proof of Work algorithm
async function mine_block(b) {
    const target = "0".repeat(b.difficulty);

    while (true) {
        b.hash = await calculateHash(b);

        if (b.hash.startsWith(target))
            return b;

        b.nonce++;

        if (b.nonce % 1000 === 0) {
            showStatus(
                "Mining... Attempts: " + b.nonce,
                "orange"
            );
        }
    }
}

// Create and mine a new block
async function mineBlock() {
    const data = document.getElementById("data").value.trim();
    const diff = Number(document.getElementById("difficulty").value);

    if (!data) {
        alert("Enter block data");
        return;
    }

    if (![2, 3, 4, 5].includes(diff)) {
        alert("Invalid difficulty");
        return;
    }

    setBusy(true);

    const prev = chain[chain.length - 1];

    let b = {
        index: prev.index + 1,
        timestamp: new Date().toISOString(),
        data: data,
        previousHash: prev.hash,
        difficulty: diff,
        nonce: 0
    };

    showStatus("Mining in progress...", "orange");

    try {
        const start = performance.now();

        await mine_block(b);

        const time = ((performance.now() - start) / 1000).toFixed(3);
        const attempts = b.nonce + 1;

        const valid = await verifyBlock(b, prev);

        if (!valid) {
            showStatus("Block verification failed!", "red");
            return;
        }

        chain.push(b);

        history.push({
            block: b,
            attempts: attempts,
            time: time,
            valid: valid
        });

        document.getElementById("output").hidden = false;

        document.getElementById("blockIndex").textContent = b.index;
        document.getElementById("blockTime").textContent = b.timestamp;
        document.getElementById("blockData").textContent = b.data;
        document.getElementById("diff").textContent = b.difficulty;
        document.getElementById("target").textContent = "0".repeat(diff);
        document.getElementById("prev").textContent = b.previousHash;
        document.getElementById("nonce").textContent = b.nonce;
        document.getElementById("hash").textContent = b.hash;
        document.getElementById("attempts").textContent = attempts;
        document.getElementById("time").textContent = time + " seconds";

        showVerification(valid);
        displayBlockchain();
        displayHistory();

        showStatus("Block mined and verified successfully!", "green");

    } catch (err) {
        showStatus("Mining failed: " + err.message, "red");
    } finally {
        setBusy(false);
    }
}

// Verify individual block
async function verifyBlock(b, prev) {
    if (!Number.isInteger(b.nonce) || b.nonce < 0)
        return false;

    if (prev) {
        if (b.index !== prev.index + 1)
            return false;

        if (b.previousHash !== prev.hash)
            return false;

        if (![2, 3, 4, 5].includes(b.difficulty))
            return false;
    } else {
        if (b.index !== 0 ||
            b.previousHash !== "0".repeat(64) ||
            b.difficulty !== 0)
            return false;
    }

    const calculated = await calculateHash(b);

    return b.hash === calculated &&
           b.hash.startsWith("0".repeat(b.difficulty));
}

// Validate entire blockchain
async function validateBlockchain() {
    setBusy(true);

    try {
        let valid = true;
        let invalid = -1;

        for (let i = 0; i < chain.length; i++) {
            const result = await verifyBlock(
                chain[i],
                chain[i - 1]
            );

            if (i > 0)
                history[i - 1].valid = result;

            if (!result && valid) {
                valid = false;
                invalid = i;
            }
        }

        displayHistory();

        if (history.length > 0)
            showVerification(history[history.length - 1].valid);

        if (valid)
            showStatus("Blockchain is VALID", "green");
        else
            showStatus("Invalid Blockchain at Block " + invalid, "red");

    } finally {
        setBusy(false);
    }
}

// Display blockchain
function displayBlockchain() {
    const div = document.getElementById("blockchain");
    div.innerHTML = "";

    chain.forEach((b, i) => {
        if (i > 0) {
            const arrow = document.createElement("div");
            arrow.className = "arrow";
            arrow.textContent = "↓";
            div.appendChild(arrow);
        }

        const box = document.createElement("pre");
        box.className = "block";
        box.textContent = JSON.stringify(b, null, 2);

        // Delete button
        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.textContent = "Delete Block";
        deleteBtn.style.backgroundColor = "#dc2626";
        deleteBtn.style.margin = "12px 0 0";

        deleteBtn.onclick = () => deleteBlock(b.index);

        box.appendChild(document.createElement("br"));
        box.appendChild(deleteBtn);

        div.appendChild(box);
    });
}

// Reject block deletion
function deleteBlock(index) {
    alert(
        "You cannot delete Block " + index +
        "! Blockchain is immutable."
    );
}

// Display mining history
function displayHistory() {
    const tbody = document.getElementById("historyBody");
    tbody.innerHTML = "";

    history.forEach(h => {
        const row = document.createElement("tr");

        const values = [
            h.block.index,
            h.block.difficulty,
            h.block.nonce,
            h.attempts,
            h.time + " seconds",
            h.block.hash,
            h.valid ? "VALID" : "INVALID"
        ];

        values.forEach((v, i) => {
            const td = document.createElement("td");
            td.textContent = v;

            if (i === 6) {
                td.style.color = h.valid ? "green" : "red";
                td.style.fontWeight = "bold";
            }

            row.appendChild(td);
        });

        tbody.appendChild(row);
    });
}

function showVerification(valid) {
    const v = document.getElementById("verification");

    v.textContent = valid ? "VALID" : "INVALID";
    v.style.color = valid ? "green" : "red";
    v.style.fontWeight = "bold";
}

function showStatus(msg, color) {
    const s = document.getElementById("status");
    s.textContent = msg;
    s.style.color = color;
}

function setBusy(busy) {
    document.getElementById("mineBtn").disabled = busy;
    document.getElementById("validateBtn").disabled = busy;
    document.getElementById("data").disabled = busy;
    document.getElementById("difficulty").disabled = busy;
}

createGenesis().catch(err => {
    showStatus(err.message, "red");
});