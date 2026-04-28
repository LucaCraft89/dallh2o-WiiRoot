(function (global) {
  var WiiApp = (global.WiiApp = global.WiiApp || {});
  var config = WiiApp.config;

  var selectedChannelUrl = "";
  var profileTypingTimer = 0;

  function stopProfileTypingAnimation() {
    if (profileTypingTimer) {
      clearTimeout(profileTypingTimer);
      profileTypingTimer = 0;
    }
  }

  function clearCustomSplash() {
    stopProfileTypingAnimation();
    $(config.splashScreenSelector)
      .removeClass(config.customDomainSplashClass)
      .removeClass(config.customProfileSplashClass)
      .find(".custom-splash-content")
      .remove();
  }

  function buildDomainSplashMarkup() {
    return [
      '<div class="custom-splash-content" aria-hidden="true">',
      '  <div class="domain-repeat-wrap">',
      '    <div class="domain-repeat-track">dallh2o.com dallh2o.com dallh2o.com dallh2o.com dallh2o.com</div>',
      '    <div class="domain-repeat-track reverse">dallh2o.com dallh2o.com dallh2o.com dallh2o.com dallh2o.com</div>',
      "  </div>",
      '  <div class="domain-home-label">HOME</div>',
      "</div>",
    ].join("");
  }

  function buildProfileSplashMarkup() {
    return [
      '<div class="custom-splash-content profile-splash-content" aria-hidden="true">',
      '  <div class="profile-splash-avatar">',
      '    <img src="' + config.profileAvatarUrl + '" alt="" />',
      "  </div>",
      '  <div class="profile-splash-copy">',
      '    <div class="profile-splash-typing"></div>',
      "  </div>",
      "</div>",
    ].join("");
  }

  function startProfileTypingAnimation() {
    var target = $(".profile-splash-typing");
    var text = config.profileName;
    var index = 0;
    var deleting = false;

    stopProfileTypingAnimation();

    if (
      !target.length ||
      !$(config.splashScreenSelector).hasClass(config.customProfileSplashClass)
    ) {
      return;
    }

    function tick() {
      if (
        !$(config.splashScreenSelector).hasClass(config.customProfileSplashClass)
      ) {
        return;
      }

      if (!deleting) {
        index += 1;
        target.text(text.slice(0, index));

        if (index >= text.length) {
          deleting = true;
          profileTypingTimer = setTimeout(tick, 900);
          return;
        }

        profileTypingTimer = setTimeout(tick, 115);
        return;
      }

      index -= 1;
      target.text(text.slice(0, index));

      if (index <= 0) {
        deleting = false;
        profileTypingTimer = setTimeout(tick, 250);
        return;
      }

      profileTypingTimer = setTimeout(tick, 70);
    }

    tick();
  }

  function applySplashFromChannelElement(channelElement) {
    var splashScreen = $(config.splashScreenSelector);
    var centerX = channelElement.offset().left + channelElement.width() / 2;
    var centerY = channelElement.offset().top + channelElement.height() / 2;

    var imageUrl = channelElement.attr("data-img");
    var backgroundColor = channelElement.attr("data-bg") || "transparent";
    var splashType = channelElement.attr("data-splash") || "";

    selectedChannelUrl = channelElement.attr("data-url") || "";

    clearCustomSplash();

    if (splashType === config.splashTypes.DOMAIN_HOME) {
      splashScreen.addClass(config.customDomainSplashClass);
      splashScreen.append(buildDomainSplashMarkup());
      splashScreen.css({
        "background-image": "none",
        "background-color": backgroundColor,
        "transform-origin": centerX + "px " + centerY + "px 0px",
      });
      return;
    }

    if (splashType === config.splashTypes.PROFILE_SOCIAL) {
      splashScreen.addClass(config.customProfileSplashClass);
      splashScreen.append(buildProfileSplashMarkup());
      splashScreen.css({
        "background-image": "none",
        "background-color": backgroundColor,
        "transform-origin": centerX + "px " + centerY + "px 0px",
      });
      setTimeout(startProfileTypingAnimation, 80);
      return;
    }

    splashScreen.css({
      "background-image": imageUrl ? "url(" + imageUrl + ")" : "none",
      "background-color": backgroundColor,
      "transform-origin": centerX + "px " + centerY + "px 0px",
    });
  }

  WiiApp.splash = {
    applySplashFromChannelElement: applySplashFromChannelElement,
    clearCustomSplash: clearCustomSplash,
    getSelectedChannelUrl: function () {
      return selectedChannelUrl;
    },
    resetSelectedChannelUrl: function () {
      selectedChannelUrl = "";
    },
  };
})(window);
