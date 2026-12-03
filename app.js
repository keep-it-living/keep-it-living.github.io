(() => {
  'use strict';

  const film = document.querySelector('#project-film');
  const playFilm = document.querySelector('#play-film');
  const chapterButtons = [...document.querySelectorAll('[data-time]')];
  const filmStatus = document.querySelector('#film-status');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pendingTime = null;
  let localVideoCopy = null;
  let loadingVideoCopy = false;

  function markChapter(active) {
    for (const button of chapterButtons) {
      if (button === active) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
  }

  function tryPlay() {
    film.play().catch(() => {
      filmStatus.textContent = 'The chapter is selected. Use the film’s play control to start.';
    });
  }

  function canSeekTo(time) {
    for (let i = 0; i < film.seekable.length; i += 1) {
      if (film.seekable.start(i) <= time && time <= film.seekable.end(i)) return true;
    }
    return false;
  }

  async function applyChapter() {
    if (pendingTime === null || loadingVideoCopy) return;
    if (film.readyState > 0 && (canSeekTo(pendingTime) || localVideoCopy !== null)) {
      film.currentTime = pendingTime;
      pendingTime = null;
      tryPlay();
      return;
    }
    if (localVideoCopy !== null) return;

    // Servers that omit partial responses can still seek in a local media object.
    loadingVideoCopy = true;
    filmStatus.textContent = 'Loading the film for chapter seeking.';
    try {
      const response = await fetch(film.querySelector('source').src);
      if (!response.ok) throw new Error('Could not load film.');
      localVideoCopy = URL.createObjectURL(await response.blob());
      film.src = localVideoCopy;
      film.load();
    } catch {
      pendingTime = null;
      filmStatus.textContent = 'The chapter could not load. Use the film’s controls to watch from the start.';
    } finally {
      loadingVideoCopy = false;
    }
  }

  film.addEventListener('loadedmetadata', applyChapter);
  film.addEventListener('play', () => { playFilm.hidden = true; });
  film.addEventListener('timeupdate', () => {
    if (pendingTime !== null) return;
    const active = chapterButtons.findLast(button => film.currentTime + .04 >= Number(button.dataset.time));
    markChapter(active ?? chapterButtons[0]);
  });
  playFilm.addEventListener('click', tryPlay);
  for (const button of chapterButtons) {
    button.addEventListener('click', () => {
      pendingTime = Number(button.dataset.time);
      markChapter(button);
      filmStatus.textContent = `Selected ${button.querySelector('span').textContent}.`;
      document.querySelector('#film').scrollIntoView({
        block: 'center', behavior: reducedMotion.matches ? 'auto' : 'smooth',
      });
      applyChapter();
    });
  }

  const plants = {
    monstera: {
      before: 'The original Monstera before propagation',
      after: 'The main Monstera cutting after propagation',
      label: 'After',
      story: 'A root check showed rot, so we took two cuttings that could grow new roots.',
    },
    lily: {
      before: 'The peace lily with wilted leaves before care',
      after: 'The peace lily with healthy new leaves after care',
      label: 'After',
      story: 'The peace lily was badly dehydrated. It recovered and put out new leaves.',
    },
    orchid: {
      before: 'The dehydrated orchid before it was cared for',
      after: 'The orchid in its pot after it received some care',
      label: 'After some care',
      story: 'The orchid was badly dehydrated and getting too much light. The later photo shows it after some care.',
    },
  };
  const plantButtons = [...document.querySelectorAll('[data-plant]')];
  const divider = document.querySelector('#plant-divider');
  const comparison = document.querySelector('#photo-compare');
  const photoBefore = document.querySelector('#photo-before');
  const photoAfter = document.querySelector('#photo-after');
  const afterLabel = document.querySelector('#after-label');
  const backup = document.querySelector('#backup');

  function updateDivider() {
    const position = Number(divider.value);
    comparison.style.setProperty('--position', `${position}%`);
    divider.setAttribute('aria-valuetext', `${position}% before, ${100 - position}% after`);
  }
  divider.addEventListener('input', updateDivider);
  for (const button of plantButtons) {
    button.addEventListener('click', () => {
      const plant = button.dataset.plant;
      const data = plants[plant];
      for (const choice of plantButtons) {
        choice.setAttribute('aria-pressed', String(choice === button));
      }
      photoBefore.src = `media/${plant}-before.webp`;
      photoBefore.alt = data.before;
      photoAfter.src = `media/${plant}-after.webp`;
      photoAfter.alt = data.after;
      afterLabel.textContent = data.label;
      document.querySelector('#plant-story').textContent = data.story;
      backup.hidden = plant !== 'monstera';
      divider.value = '50';
      updateDivider();
    });
  }
  updateDivider();

  const cycle = {
    light: ['Light enters', 'Light powers growth', 'Light passes through the glass. Plants use it to make sugars and grow.'],
    vapour: ['Vapour rises', 'Water goes into the air', 'Water evaporates from the soil. Leaves also release water vapour. That’s transpiration.'],
    drops: ['Drops form', 'Water condenses', 'Water vapour cools on the glass and turns into drops. The drops grow and fall.'],
    soil: ['Water returns', 'The cycle starts again', 'The soil takes up the drops, and roots take up water again. Decomposers also return nutrients to the soil.'],
  };
  const phases = Object.keys(cycle);
  const stepButtons = [...document.querySelectorAll('#cycle-steps button')];
  const cycleVisual = document.querySelector('#cycle-visual');
  const playCycle = document.querySelector('#play-cycle');
  let cycleTimer = null;

  function showPhase(phase) {
    const [badge, heading, description] = cycle[phase];
    cycleVisual.dataset.phase = phase;
    document.querySelector('#cycle-badge').textContent = badge;
    document.querySelector('#cycle-heading').textContent = heading;
    document.querySelector('#cycle-description').textContent = description;
    for (const button of stepButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.phase === phase));
    }
  }
  function stopCycle() {
    clearInterval(cycleTimer);
    cycleTimer = null;
    playCycle.setAttribute('aria-pressed', 'false');
    playCycle.textContent = 'Play the whole cycle';
  }
  for (const button of stepButtons) {
    button.addEventListener('click', () => {
      stopCycle();
      showPhase(button.dataset.phase);
    });
  }
  playCycle.addEventListener('click', () => {
    if (cycleTimer !== null) {
      stopCycle();
      return;
    }
    let index = 0;
    showPhase(phases[index]);
    playCycle.setAttribute('aria-pressed', 'true');
    playCycle.textContent = 'Pause the cycle';
    cycleTimer = window.setInterval(() => {
      index += 1;
      if (index === phases.length) stopCycle();
      else showPhase(phases[index]);
    }, 3700);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && cycleTimer !== null) stopCycle();
  });

  const evidence = {
    standing: {
      habitat: [
        'Mature trees already provide places for birds, insects and epiphytes to live.',
        'Planting can bring habitat back to cleared land, and complex forest homes take time to develop.',
      ],
      carbon: [
        'Standing trees already hold carbon in their wood and roots. Keeping them in place helps keep that carbon stored.',
        'Young trees take in carbon dioxide as they grow and accumulate carbon over time.',
      ],
      time: [
        'Protecting an existing forest keeps its mature habitat and food webs working today.',
        'A tropical forest study estimated over 120 years for the mix of tree species to come close to an old-growth forest.',
      ],
    },
    cleared: {
      habitat: [
        'Protecting any nearby forest preserves homes for wildlife that can help the cleared area recover.',
        'Native trees can start to rebuild shade, shelter and food sources on the cleared ground.',
      ],
      carbon: [
        'Protecting nearby forest helps keep the carbon still stored in standing trees.',
        'As native trees grow on the cleared land, they can build new carbon storage.',
      ],
      time: [
        'Protecting nearby forest helps preserve a source of seeds and wildlife while the cleared area recovers.',
        'Planting can begin recovery on cleared land. Rebuilding a mature forest takes time.',
      ],
    },
  };
  const decision = document.querySelector('.decision-controls');
  const protectOption = document.querySelector('#protect-option');
  const plantOption = document.querySelector('#plant-option');
  decision.addEventListener('change', () => {
    const land = decision.querySelector('input[name="land"]:checked').value;
    const priority = decision.querySelector('input[name="priority"]:checked').value;
    const [protect, plant] = evidence[land][priority];
    document.querySelector('#protect-evidence').textContent = protect;
    document.querySelector('#plant-evidence').textContent = plant;
    protectOption.dataset.relevant = String(land === 'standing');
    plantOption.dataset.relevant = String(land === 'cleared');
  });
  const verdictButton = document.querySelector('#reveal-verdict');
  const verdict = document.querySelector('#verdict-copy');
  verdictButton.addEventListener('click', () => {
    const reveal = verdict.hidden;
    verdict.hidden = !reveal;
    verdictButton.setAttribute('aria-expanded', String(reveal));
    verdictButton.textContent = reveal ? 'Hide our verdict' : 'Reveal our verdict';
  });
})();
