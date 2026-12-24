const file = document.getElementById("file");
const audio = document.getElementById("audio");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let txtValues = [0,0,22,22,22,22,22,22,22,22,22,22,22,22,22,22,99,97,96,95,93,92,91,89,87,86,85,83,82,81,79,78,77,75,74,72,71,70,68,68,66,65,64,62,61,60,58,57,55,54,78,77,75,74,73,71,70,69,67,66,65,63,62,60,59,58,57,56,54,53,52,50,49,47,46,45,43,42,41,39,38,36,35,33,32,54,52,51,50,48,48,46,45,44,43,41,40,39,37,35,34,33,31,30,29,27,26,25,23,22,21,20,18,17,16,14,14,12,11,10,8,7,6,4,3,2,0,0];


file.onchange = () => {
    if (!file.files.length) return;
    audio.src = URL.createObjectURL(file.files[0]); 
};

let audioCtx;
let analyzer;
let data;


audio.onplay = () => {
    if (!audioCtx) {
        audioCtx = new AudioContext();

        const source = audioCtx.createMediaElementSource(audio);
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer);
        analyzer.connect(audioCtx.destination);

        analyzer.fftSize = 256;
        data = new Uint8Array(analyzer.frequencyBinCount);

        analyzer.smoothingTimeConstant = 0.7;

        draw();
    }

    audioCtx.resume();
};

function draw() {
    analyzer.getByteFrequencyData(data);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const barHeight = canvas.height / data.length;
    const centerX = canvas.width / 2;

    for (let i = 0; i < data.length; i++) {
        const width = (txtValues[i] / 100) * 600 + data[i];
        const half = width / 2;
        const y = canvas.height - (1 + i) * barHeight;
        const hue = (data[i] / 127.5 - 0.8) * 55 + 130

        ctx.fillStyle = `hsl(${hue}, 80%, 30%)`;

        ctx.fillRect(
            centerX - half,
            y,
            half,
            barHeight
        );
        ctx.fillRect(
            centerX,
            y,
            half,
            barHeight
        );

    }

    requestAnimationFrame(draw);
}

let tapX = 0;
let tapY = 0;
let giftCount = 0;
let placing = false;


function showGift(gift) {
    const image = document.createElement("img");
    image.src = gift.picture;
    image.className = "gift";
    image.style.left = gift.x + "%";
    image.style.top = gift.y + "%";

    image.addEventListener("click", function () {
        readGift.src = gift.picture;
        readMessage.textContent = gift.message;
        readName.textContent = "from " + gift.name;
        readBox.showModal();
    });

    tree.appendChild(image);

    giftCount = giftCount + 1;
    count.textContent = "gifts: " + giftCount;
}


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

    const box = tree.getBoundingClientRect();
    tapX = Math.round((event.clientX - box.left) / box.width * 100);
    tapY = Math.round((event.clientY - box.top) / box.height * 100);

    stopPlacing();
    writeBox.showModal();
});


form.addEventListener("submit", function (event) {
    event.preventDefault();
    const picture = form.querySelector("input[name='gift']:checked").value;

    notebook.push({
        name: nameInput.value.trim(),
        message: messageInput.value.trim(),
        picture: picture,
        x: tapX,
        y: tapY
    });

    messageInput.value = "";
    writeBox.close();
});


formCancel.addEventListener("click", function () {
    writeBox.close();
});

closeButton.addEventListener("click", function () {
    readBox.close();
});