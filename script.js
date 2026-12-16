const svg = document.querySelector('svg');
let timer;

// Enable hand-drawn style on the entire SVG
svg.classList.add('hand-drawn');

function showExpression(expression, duration) {
    clearTimeout(timer);

    svg.classList.remove('yawning', 'shocked');
    if (expression) {
        svg.classList.add(expression);
    }

    // Center gaze immediately if the expression is 'shocked'
    if (expression === 'shocked') {
        eyes.forEach(eye => {
            eye.iris.classList.remove('returning');
            eye.iris.style.transform = 'translate(0px, 0px)';
        });
    }

    timer = setTimeout(() => {
        svg.classList.remove(expression);
    }, duration);
}

const leftEye = document.getElementById('left-eye');
const rightEye = document.getElementById('right-eye');
const leftBrow = document.getElementById('left-brow');
const rightBrow = document.getElementById('right-brow');
const pokeHint = document.querySelector('.poke-hint');

const defaultHint = "Psst... Santa's eyes are <strong>totally</strong> poke-proof. Definitely don't click them.";
const pokedHint = '<strong>WHAT ARE YOU DOING?!</strong> I TOLD YOU NOT TO POKE HIM!';
const bothEyesHint = '<strong>BOTH EYES?!</strong> ARE YOU OUT OF YOUR MIND?!';

// Separate timers for each eye so they can open and fade back to white independently
const timers = {
    left: { open: null, white: null },
    right: { open: null, white: null }
};

function pokeEye(clickedEye, otherEye, clickedBrow, otherBrow, clickedKey, otherKey) {
    // 1. Reset timers for the clicked eye
    clearTimeout(timers[clickedKey].open);
    clearTimeout(timers[clickedKey].white);
    clickedEye.classList.remove('squinting');

    // 2. Turn the clicked eye red, close it completely, and lower the eyebrow
    clickedEye.classList.add('poked', 'closed');
    clickedBrow.classList.add('lowered');

    // 3. Check if the other eye is already CLOSED (both clicked quickly in a row)
    if (otherEye.classList.contains('closed')) {
        pokeHint.innerHTML = bothEyesHint;
        clearTimeout(timers[otherKey].open);
        clearTimeout(timers[otherKey].white);

        timers[otherKey].open = setTimeout(() => {
            otherEye.classList.remove('closed');
            otherBrow.classList.remove('lowered');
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

        timers[clickedKey].white = setTimeout(() => {
            clickedEye.classList.remove('poked');
        }, 3300);
    }, 1200);
}

leftEye.addEventListener('click', () => pokeEye(leftEye, rightEye, leftBrow, rightBrow, 'left', 'right'));
rightEye.addEventListener('click', () => pokeEye(rightEye, leftEye, rightBrow, leftBrow, 'right', 'left'));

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

// Maximum distance (in SVG units) the pupil can move from the center
const maxDistance = 40;

window.addEventListener('mousemove', (event) => {
    // If the character is shocked: lock gaze straight ahead
    if (svg.classList.contains('shocked')) {
        eyes.forEach(eye => {
            eye.iris.classList.remove('returning');
            eye.iris.style.transform = 'translate(0px, 0px)';
        });
        return;
    }

    eyes.forEach(eye => {
        // Remove the slow transition so the gaze tracks the cursor snappily again
        eye.iris.classList.remove('returning');

        const rect = eye.group.getBoundingClientRect();
        const eyeCenterX = rect.left + rect.width / 2;
        const eyeCenterY = rect.top + rect.height / 2;

        const deltaX = event.clientX - eyeCenterX;
        const deltaY = event.clientY - eyeCenterY;

        const angle = Math.atan2(deltaY, deltaX);
        const distance = Math.min(maxDistance, Math.hypot(deltaX, deltaY) * 0.25);

        const moveX = Math.cos(angle) * distance;
        const moveY = Math.sin(angle) * distance;

        eye.iris.style.transform = `translate(${moveX}px, ${moveY}px)`;
    });
});

document.addEventListener('mouseleave', () => {
    eyes.forEach(eye => {
        // Enable the slow transition before resetting the position
        eye.iris.classList.add('returning');
        eye.iris.style.transform = 'translate(0px, 0px)';
    });
}); 