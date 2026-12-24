const firebaseConfig = {
  apiKey: "AIzaSyDbRP3iNjLxwQUyRhM_Q1wyz-N2dEfeNaQ",
  authDomain: "xmas-tree-visualizer.firebaseapp.com",
  databaseURL: "https://xmas-tree-visualizer-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "xmas-tree-visualizer",
  storageBucket: "xmas-tree-visualizer.firebasestorage.app",
  messagingSenderId: "1047935370013",
  appId: "1:1047935370013:web:e570e8710f3e2669dbd7f4"
};
firebase.initializeApp(firebaseConfig);
const notebook = firebase.database().ref("gifts");
const tree = document.querySelector(".container");
const file = document.getElementById("file");
const audio = document.getElementById("audio");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// Zorg dat .container het referentiepunt is voor absolute positionering
if (getComputedStyle(tree).position === "static") {
    tree.style.position = "relative";
}

let txtValues = [0,0,22,22,22,22,22,22,22,22,22,22,22,22,22,22,99,97,96,95,93,92,91,89,87,86,85,83,82,81,79,78,77,75,74,72,71,70,68,68,66,65,64,62,61,60,58,57,55,54,78,77,75,74,73,71,70,69,67,66,65,63,62,60,59,58,57,56,54,53,52,50,49,47,46,45,43,42,41,39,38,36,35,33,32,54,52,51,50,48,48,46,45,44,43,41,40,39,37,35,34,33,31,30,29,27,26,25,23,22,21,20,18,17,16,14,14,12,11,10,8,7,6,4,3,2,0,0];


file.onchange = () => {
    if (!file.files.length) return;
    audio.src = URL.createObjectURL(file.files[0]); 
};

let audioCtx;
let analyzer;
let data = new Uint8Array(128);


function setupAudio() {
    if (audioCtx) return;
    audioCtx = new AudioContext();

    const source = audioCtx.createMediaElementSource(audio);
    analyzer = audioCtx.createAnalyser();

    source.connect(analyzer);
    analyzer.connect(audioCtx.destination);

    analyzer.fftSize = 256;
    data = new Uint8Array(analyzer.frequencyBinCount);

    analyzer.smoothingTimeConstant = 0.7;
}


audio.onplay = () => {
    setupAudio();
    audioCtx.resume();
};

function draw() {
    if (analyzer) {
        analyzer.getByteFrequencyData(data);
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const barHeight = canvas.height / data.length;
    const centerX = canvas.width / 2;

    for (let i = 0; i < data.length; i++) {
        const width = (txtValues[i] / 100) * 600 + data[i];
        const half = width / 2;
        const y = canvas.height - (1 + i) * barHeight;
        const hue = (data[i] / 127.5 - 0.8) * 55 + 130

        ctx.fillStyle = `hsl(${hue}, 80%, 30%)`;

        ctx.fillRect(centerX - half, y, half, barHeight);
        ctx.fillRect(centerX, y, half, barHeight);
    }

    requestAnimationFrame(draw);
}

draw();


let tapX = 0;
let tapY = 0;
let giftCount = 0;
let placing = false;


// Zet een gift op de juiste plek op basis van de canvas-afmetingen (in px, niet %)
function positionGift(image) {
    const xPct = parseFloat(image.dataset.x) || 0;
    const yPct = parseFloat(image.dataset.y) || 0;
    const canvasRect = canvas.getBoundingClientRect();
    const treeRect = tree.getBoundingClientRect();

    image.style.left = (canvasRect.left - treeRect.left + (xPct / 100) * canvasRect.width) + "px";
    image.style.top  = (canvasRect.top  - treeRect.top  + (yPct / 100) * canvasRect.height) + "px";
}


function showGift(gift) {
    const image = document.createElement("img");
    image.src = gift.picture;
    image.className = "gift";
    image.style.position = "absolute";
    image.style.transform = "translate(-50%, -50%)";
    image.dataset.x = gift.x;
    image.dataset.y = gift.y;

    positionGift(image);

    image.addEventListener("click", function () {
        readGift.src = gift.picture;
        readMessage.textContent = gift.message;
        readName.textContent = "from " + gift.name;

        const url = gift.music || "";
        if (/^https?:\/\//i.test(url)) {
            readMusic.href = url;
            readMusic.hidden = false;
        } else {
            readMusic.hidden = true;
            readMusic.removeAttribute("href");
        }

        readBox.showModal();
    });

    tree.appendChild(image);

    giftCount = giftCount + 1;
    count.textContent = "gifts: " + giftCount;
}


// Herpositioneer bij resize (anders staan gifts na een resize weer verkeerd)
window.addEventListener("resize", () => {
    document.querySelectorAll(".gift").forEach(positionGift);
});


notebook.on("child_added", function (snapshot) {
    showGift(snapshot.val());
});


hangButton.addEventListener("click", function () {
    placing = true;
    tree.classList.add("placing");
    hint.hidden = false;
    hangButton.hidden = true;
    cancelButton.hidden = false;
});

function stopPlacing() {
    placing = false;
    tree.classList.remove("placing");
    hint.hidden = true;
    hangButton.hidden = false;
    cancelButton.hidden = true;
}

cancelButton.addEventListener("click", stopPlacing);


tree.addEventListener("click", function (event) {
    if (!placing) return;

    const box = canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width * 100;
    const y = (event.clientY - box.top) / box.height * 100;

    if (x < 0 || x > 100 || y < 0 || y > 100) return;

    tapX = Math.round(x);
    tapY = Math.round(y);

    stopPlacing();
    writeBox.showModal();
});


form.addEventListener("submit", function (event) {
    event.preventDefault();
    const picture = form.querySelector("input[name='gift']:checked").value;

    notebook.push({
        name: nameInput.value.trim(),
        message: messageInput.value.trim(),
        music: musicInput.value.trim(),
        picture: picture,
        x: tapX,
        y: tapY
    });

    messageInput.value = "";
    musicInput.value = "";
    writeBox.close();
});


formCancel.addEventListener("click", function () {
    writeBox.close();
});

closeButton.addEventListener("click", function () {
    readBox.close();
});