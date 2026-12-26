const transactions = document.getElementById("transactions");

function addTransaction(value = "") {
    const row = document.createElement("div");
    row.className = "transaction";

    const input = document.createElement("input");
    input.placeholder = "Enter transaction";
    input.value = value;

    const btn = document.createElement("button");
    btn.textContent = "Remove";
    btn.className = "remove";
    btn.onclick = () => row.remove();

    row.append(input, btn);
    transactions.appendChild(row);
}

async function sha256(data) {
    const bytes = new TextEncoder().encode(data);
    const hash = await crypto.subtle.digest("SHA-256", bytes);

    return Array.from(new Uint8Array(hash))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");
}

async function generateTree() {
    const tx = [...transactions.querySelectorAll("input")]
        .map(i => i.value.trim())
        .filter(v => v !== "");

    if (tx.length === 0) {
        alert("Enter at least one transaction");
        return;
    }

    let details = [];
    let level = 0;

    let nodes = await Promise.all(
        tx.map(async (t, i) => ({
            hash: await sha256(t),
            label: "H" + (i + 1),
            transaction: t
        }))
    );

    nodes.forEach(n => {
        details.push({
            level: 0,
            node: n,
            previous: n.transaction
        });
    });

    while (nodes.length > 1) {
        level++;

        if (nodes.length % 2 !== 0) {
            nodes.push({
                ...nodes[nodes.length - 1],
                duplicate: true
            });
        }

        let parents = [];

        for (let i = 0; i < nodes.length; i += 2) {
            const left = nodes[i];
            const right = nodes[i + 1];

            const parent = {
                hash: await sha256(left.hash + right.hash),
                label: "L" + level + "-H" + (i / 2 + 1),
                left: left,
                right: right
            };

            parents.push(parent);

            details.push({
                level: level,
                node: parent,
                previous:
                    "Left: " + left.hash +
                    "\nRight: " + right.hash
            });
        }

        nodes = parents;
    }

    const root = nodes[0];

    document.getElementById("output").hidden = false;
    document.getElementById("root").textContent = root.hash;

    document.getElementById("result").textContent =
        "Merkle Tree Generated Successfully!";

    const tree = document.getElementById("tree");
    tree.innerHTML = "";

    const ul = document.createElement("ul");
    ul.appendChild(displayNode(root, true));
    tree.appendChild(ul);

    displayDetails(details, root);
}

function displayNode(node, isRoot = false) {
    const li = document.createElement("li");
    const box = document.createElement("div");

    box.className = "node";

    if (isRoot)
        box.classList.add("root-node");
    else if (node.transaction)
        box.classList.add("leaf");

    const title = document.createElement("strong");
    title.textContent = isRoot ? "Merkle Root" : node.label;

    const hash = document.createElement("p");
    hash.textContent = node.hash;

    box.append(title, hash);

    if (node.transaction) {
        const tx = document.createElement("small");
        tx.textContent = node.transaction;
        box.appendChild(tx);
    }

    li.appendChild(box);

    if (node.left && node.right) {
        const ul = document.createElement("ul");

        ul.appendChild(displayNode(node.left));

        if (!node.right.duplicate)
            ul.appendChild(displayNode(node.right));

        li.appendChild(ul);
    }

    return li;
}

function displayDetails(details, root) {
    let section = document.getElementById("details");

    if (!section) {
        section = document.createElement("div");
        section.id = "details";
        document.getElementById("output").appendChild(section);
    }

    section.innerHTML = `
        <h2>Level-wise Hash Calculation Details</h2>
        <table class="details-table">
            <thead>
                <tr>
                    <th>Level</th>
                    <th>Node</th>
                    <th>Previous Hash / Transaction</th>
                    <th>New Hash (SHA-256)</th>
                </tr>
            </thead>
            <tbody></tbody>
        </table>
    `;

    const tbody = section.querySelector("tbody");

    details.forEach(d => {
        const row = document.createElement("tr");

        const values = [
            "Level " + d.level,
            d.node === root ? "Merkle Root" : d.node.label,
            d.previous,
            d.node.hash
        ];

        values.forEach(v => {
            const td = document.createElement("td");
            td.textContent = v;
            row.appendChild(td);
        });

        if (d.node === root)
            row.className = "root-row";

        tbody.appendChild(row);
    });
}

addTransaction("a");
addTransaction("b");
addTransaction("c");
addTransaction("d");