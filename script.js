const svg = document.querySelector('svg');
let timer;

// Enable hand-drawn style on the entire SVG
svg.classList.add('hand-drawn');

// =========================================
// CROSS-BROWSER SVG PATH MORPHING (Safari + Chrome)
// =========================================
const mouthEl = document.querySelector('.mouth');
const hatBodyEl = document.querySelector('.hat-body');

const PATHS = {
    mouth: {
        normal:  "M 280 445 C 280 432, 420 432, 420 445 C 420 458, 280 458, 280 445 Z",
        grimace: "M 322 445 C 335 434, 365 434, 378 445 C 365 456, 335 456, 322 445 Z",
        shocked: "M 280 445 C 280 370, 420 370, 420 445 C 420 520, 280 520, 280 445 Z",
        yawning: "M 310 445 C 310 370, 390 370, 390 445 C 390 520, 310 520, 310 445 Z"
    },
    hat: {
        normal:  "M 164 185 C 172 15, 395 -25, 495 55 C 545 95, 565 180, 558 250 C 535 245, 505 225, 482 195 C 390 175, 250 170, 164 185 Z",
        shocked: "M 164 185 C 155 -20, 385 -65, 495 15 C 555 55, 580 135, 575 205 C 548 205, 512 195, 482 195 C 390 175, 250 170, 164 185 Z",
        yawning: "M 164 185 C 185 35, 405 -5, 495 75 C 540 115, 558 195, 550 265 C 528 258, 502 235, 482 195 C 390 175, 250 170, 164 185 Z"
    }
};

const morphAnimations = new WeakMap();

function morphPath(element, targetPath, duration = 350) {
    if (!element) return;
    if (morphAnimations.has(element)) {
        cancelAnimationFrame(morphAnimations.get(element));
    }

    const currentPath = element.getAttribute('d') || targetPath;
    const numRegex = /-?\d*\.?\d+/g;
    const startNums = currentPath.match(numRegex).map(Number);
    const endNums = targetPath.match(numRegex).map(Number);
    const templateParts = targetPath.split(numRegex);

    if (startNums.length !== endNums.length) {
        element.setAttribute('d', targetPath);
        return;
    }

    const startTime = performance.now();

    function step(now) {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        // Ease-out cubic
        const ease = 1 - Math.pow(1 - t, 3);

        let result = templateParts[0];
        for (let i = 0; i < endNums.length; i++) {
            const val = startNums[i] + (endNums[i] - startNums[i]) * ease;
            result += val.toFixed(2) + templateParts[i + 1];
        }

        element.setAttribute('d', result);

        if (t < 1) {
            morphAnimations.set(element, requestAnimationFrame(step));
        }
    }

    morphAnimations.set(element, requestAnimationFrame(step));
}

// =========================================
// FACIAL EXPRESSIONS (Shocked / Yawning)
// =========================================
const leftEye = document.getElementById('left-eye');
const rightEye = document.getElementById('right-eye');
const leftBrow = document.getElementById('left-brow');
const rightBrow = document.getElementById('right-brow');
const pokeHint = document.querySelector('.poke-hint');

function showExpression(expression, duration) {
    clearTimeout(timer);

    svg.classList.remove('yawning', 'shocked');
    if (expression) {
        svg.classList.add(expression);
    }

    // Morph mouth smoothly on both desktop and mobile
    morphPath(mouthEl, PATHS.mouth[expression] || PATHS.mouth.normal, 350);

    // Center gaze immediately if the expression is 'shocked'
    if (expression === 'shocked') {
        eyes.forEach(eye => {
            eye.iris.classList.remove('returning');
            eye.iris.style.transform = 'translate(0px, 0px)';
        });
    }

    timer = setTimeout(() => {
        svg.classList.remove(expression);
        const isEyeClosed = leftEye.classList.contains('closed') || rightEye.classList.contains('closed');
        morphPath(mouthEl, isEyeClosed ? PATHS.mouth.grimace : PATHS.mouth.normal, 350);
    }, duration);
}

// =========================================
// EYE POKE INTERACTION
// =========================================
const defaultHint = "Psst... Santa's eyes are <strong>totally</strong> poke-proof. Definitely don't click them.";
const pokedHint = '<strong>WHAT ARE YOU DOING?!</strong> I TOLD YOU NOT TO POKE HIM!';
const bothEyesHint = '<strong>BOTH EYES?!</strong> ARE YOU OUT OF YOUR MIND?!';

const timers = {
    left: { open: null, white: null },
    right: { open: null, white: null }
};

function pokeEye(clickedEye, otherEye, clickedBrow, otherBrow, clickedKey, otherKey) {
    // 1. Reset timers for the clicked eye
    clearTimeout(timers[clickedKey].open);
    clearTimeout(timers[clickedKey].white);
    clickedEye.classList.remove('squinting');

    // 2. Turn the clicked eye red, close it completely, lower the eyebrow, and grimace
    clickedEye.classList.add('poked', 'closed');
    clickedBrow.classList.add('lowered');
    if (!svg.classList.contains('shocked') && !svg.classList.contains('yawning')) {
        morphPath(mouthEl, PATHS.mouth.grimace, 200);
    }

    // 3. Check if the other eye is already CLOSED (both clicked quickly in a row)
    if (otherEye.classList.contains('closed')) {
        pokeHint.innerHTML = bothEyesHint;
        clearTimeout(timers[otherKey].open);
        clearTimeout(timers[otherKey].white);

        timers[otherKey].open = setTimeout(() => {
            otherEye.classList.remove('closed');
            otherBrow.classList.remove('lowered');

            if (!clickedEye.classList.contains('closed') && !svg.classList.contains('shocked') && !svg.classList.contains('yawning')) {
                morphPath(mouthEl, PATHS.mouth.normal, 300);
            }

            timers[otherKey].white = setTimeout(() => {
                otherEye.classList.remove('poked');
            }, 3300);
        }, 1200);

    } else {
        // Keep the "BOTH EYES?!" text if it has already been triggered
        if (pokeHint.innerHTML !== bothEyesHint) {
            pokeHint.innerHTML = pokedHint;
        }
        otherEye.classList.add('squinting');
    }

    // 4. Schedule eye opening (and raising the brow) as well as fading back to white
    timers[clickedKey].open = setTimeout(() => {
        clickedEye.classList.remove('closed');
        clickedBrow.classList.remove('lowered');
        otherEye.classList.remove('squinting');

        if (!otherEye.classList.contains('closed') && !svg.classList.contains('shocked') && !svg.classList.contains('yawning')) {
            morphPath(mouthEl, PATHS.mouth.normal, 300);
        }

        timers[clickedKey].white = setTimeout(() => {
            clickedEye.classList.remove('poked');
        }, 3300);
    }, 1200);
}

leftEye.addEventListener('click', () => pokeEye(leftEye, rightEye, leftBrow, rightBrow, 'left', 'right'));
rightEye.addEventListener('click', () => pokeEye(rightEye, leftEye, rightBrow, leftBrow, 'right', 'left'));

// =========================================
// GAZE TRACKING (Mouse & Touch)
// =========================================
const eyes = [
    {
        group: document.getElementById('left-eye'),
        iris: document.querySelector('#left-eye .iris-and-pupil')
    },
    {
        group: document.getElementById('right-eye'),
        iris: document.querySelector('#right-eye .iris-and-pupil')
    }
];

const maxDistance = 40;

function updateGaze(clientX, clientY) {
    if (svg.classList.contains('shocked')) {
        eyes.forEach(eye => {
            eye.iris.classList.remove('returning');
            eye.iris.style.transform = 'translate(0px, 0px)';
        });
        return;
    }

    eyes.forEach(eye => {
        eye.iris.classList.remove('returning');

        const rect = eye.group.getBoundingClientRect();
        const eyeCenterX = rect.left + rect.width / 2;
        const eyeCenterY = rect.top + rect.height / 2;

        const deltaX = clientX - eyeCenterX;
        const deltaY = clientY - eyeCenterY;

        const angle = Math.atan2(deltaY, deltaX);
        const distance = Math.min(maxDistance, Math.hypot(deltaX, deltaY) * 0.25);

        const moveX = Math.cos(angle) * distance;
        const moveY = Math.sin(angle) * distance;

        eye.iris.style.transform = `translate(${moveX}px, ${moveY}px)`;
    });
}

function resetGaze() {
    eyes.forEach(eye => {
        eye.iris.classList.add('returning');
        eye.iris.style.transform = 'translate(0px, 0px)';
    });
}

window.addEventListener('mousemove', (event) => updateGaze(event.clientX, event.clientY));
document.addEventListener('mouseleave', resetGaze);

window.addEventListener('touchmove', (event) => {
    if (event.touches.length > 0) {
        updateGaze(event.touches[0].clientX, event.touches[0].clientY);
    }
}, { passive: true });
window.addEventListener('touchend', resetGaze);