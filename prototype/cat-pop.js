// One event can decorate a spawn, a recovery, or any future appearance.
window.pixelCatPopV1 = function(owner, {point, surface, scale = owner.scale, seed = 1, colours} = {}) {
  const effects = window.pixelCatEffectsV1;
  if (!effects || !point || !surface) return 0;
  effects.recipes.pop ??= {
    colour: '#ffc06b', count: 4, probability: 1, life: 420, gravity: 34, drift: 21, size: .49,
  };
  return effects.emit(owner, 'pop', point, surface, seed, scale, {
    colours: colours ?? ['#ffc06b', '#ff889d', '#b7ebae', '#a4d7ff'],
  });
};
