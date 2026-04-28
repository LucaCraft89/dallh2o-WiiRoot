(function (global) {
  var WiiApp = (global.WiiApp = global.WiiApp || {});
  var config = WiiApp.config;

  function playAudioById(audioId) {
    var element = document.getElementById(audioId);
    if (!element) {
      return;
    }

    var playPromise = element.play();
    if (playPromise && typeof playPromise.catch === "function") {
      // Ignore expected browser autoplay rejections to avoid noisy unhandled promise logs.
      playPromise.catch(function () {});
    }
  }

  WiiApp.audio = {
    hover: function () {
      playAudioById(config.audioIds.hover);
    },
    select: function () {
      playAudioById(config.audioIds.select);
    },
    zip: function () {
      playAudioById(config.audioIds.zip);
      playAudioById(config.audioIds.select);

      var music = document.getElementById(config.audioIds.backgroundMusic);
      if (music) {
        music.pause();
      }
    },
    back: function () {
      playAudioById(config.audioIds.back);
    },
    playBackgroundMusic: function () {
      playAudioById(config.audioIds.backgroundMusic);
    },
    playStartupSound: function () {
      playAudioById(config.audioIds.startup);
    },
  };

  // Backward compatibility for existing inline handlers or external references.
  global.hover = WiiApp.audio.hover;
  global.select = WiiApp.audio.select;
  global.zip = WiiApp.audio.zip;
  global.back = WiiApp.audio.back;
})(window);
