(function (global) {
  var WiiApp = (global.WiiApp = global.WiiApp || {});
  var config = WiiApp.config;
  var pointerStorageKey = "wii-pointer-settings-v1";

  var pointerDefaults = {
    sensitivity: 6,
    tilt: 12,
    size: 100,
    smoothing: 35,
    wobble: 8,
    trail: 35,
  };

  function clampNumber(value, min, max) {
    var numberValue = Number(value);
    if (Number.isNaN(numberValue)) {
      return min;
    }

    if (numberValue < min) {
      return min;
    }
    if (numberValue > max) {
      return max;
    }
    return numberValue;
  }

  function loadPointerSettings() {
    var loaded = $.extend({}, pointerDefaults);

    try {
      var rawSettings = global.localStorage.getItem(pointerStorageKey);
      if (!rawSettings) {
        return loaded;
      }

      var parsedSettings = JSON.parse(rawSettings);
      loaded.sensitivity = clampNumber(parsedSettings.sensitivity, 1, 10);
      loaded.tilt = clampNumber(parsedSettings.tilt, 0, 30);
      loaded.size = clampNumber(parsedSettings.size, 70, 180);
      loaded.smoothing = clampNumber(parsedSettings.smoothing, 5, 80);
      loaded.wobble = clampNumber(parsedSettings.wobble, 0, 25);
      loaded.trail = clampNumber(parsedSettings.trail, 0, 80);
      return loaded;
    } catch (error) {
      return loaded;
    }
  }

  function savePointerSettings(pointerState) {
    try {
      global.localStorage.setItem(
        pointerStorageKey,
        JSON.stringify(pointerState),
      );
    } catch (error) {
      return;
    }
  }

  function createPointerController() {
    var pointerState = loadPointerSettings();
    var pointerElement = null;
    var enabled = false;
    var pointerModeEnabled = false;
    var targetX = global.innerWidth / 2;
    var targetY = global.innerHeight / 2;
    var pointerX = targetX;
    var pointerY = targetY;

    function setModeEnabled(nextValue) {
      pointerModeEnabled = Boolean(nextValue);

      if (!enabled || !pointerElement) {
        return;
      }

      if (pointerModeEnabled) {
        document.body.classList.add("pointer-enhanced");
        pointerElement.classList.add("active");
      } else {
        document.body.classList.remove("pointer-enhanced");
        pointerElement.classList.remove("active");
      }
    }

    function updateToggleUi(viewRoot) {
      if (!viewRoot || !viewRoot.length) {
        return;
      }

      var toggleButton = viewRoot.find("#pointer-enhance-toggle");
      var toggleValue = viewRoot.find("#pointer-toggle-value");

      if (!toggleButton.length || !toggleValue.length) {
        return;
      }

      if (pointerModeEnabled) {
        toggleButton.addClass("active");
        toggleButton.attr("data-enabled", "true");
        toggleButton.text("Disable Enhanced Pointer");
        toggleValue.text("On (enhanced pointer)");
        return;
      }

      toggleButton.removeClass("active");
      toggleButton.attr("data-enabled", "false");
      toggleButton.text("Enable Enhanced Pointer");
      toggleValue.text("Off (original cursor)");
    }

    function applyPointerVisuals() {
      if (!pointerElement) {
        return;
      }

      pointerElement.style.setProperty(
        "--pointer-size",
        String(pointerState.size / 100),
      );
      pointerElement.style.setProperty(
        "--pointer-trail",
        String(pointerState.trail / 100),
      );
    }

    function applyPointerSetting(settingName, value) {
      if (settingName === "sensitivity") {
        pointerState.sensitivity = clampNumber(value, 1, 10);
      }
      if (settingName === "tilt") {
        pointerState.tilt = clampNumber(value, 0, 30);
      }
      if (settingName === "size") {
        pointerState.size = clampNumber(value, 70, 180);
      }
      if (settingName === "smoothing") {
        pointerState.smoothing = clampNumber(value, 5, 80);
      }
      if (settingName === "wobble") {
        pointerState.wobble = clampNumber(value, 0, 25);
      }
      if (settingName === "trail") {
        pointerState.trail = clampNumber(value, 0, 80);
      }

      applyPointerVisuals();
      savePointerSettings(pointerState);
    }

    function bindControls(viewRoot) {
      if (!viewRoot || !viewRoot.length) {
        return;
      }

      updateToggleUi(viewRoot);
      viewRoot
        .find("#sensor-sensitivity")
        .val(String(pointerState.sensitivity))
        .trigger("input");
      viewRoot
        .find("#sensor-tilt")
        .val(String(pointerState.tilt))
        .trigger("input");
      viewRoot
        .find("#pointer-size")
        .val(String(pointerState.size))
        .trigger("input");
      viewRoot
        .find("#pointer-smoothing")
        .val(String(pointerState.smoothing))
        .trigger("input");
      viewRoot
        .find("#pointer-wobble")
        .val(String(pointerState.wobble))
        .trigger("input");
      viewRoot
        .find("#pointer-trail")
        .val(String(pointerState.trail))
        .trigger("input");
    }

    function onMouseMove(event) {
      if (!enabled) {
        return;
      }

      targetX = event.clientX;
      targetY = event.clientY;
      if (pointerElement && pointerModeEnabled) {
        pointerElement.classList.add("active");
      }
    }

    function onMouseLeave() {
      if (!pointerElement) {
        return;
      }
      pointerElement.classList.remove("active");
    }

    function onMouseEnter(event) {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!pointerElement || !pointerModeEnabled) {
        return;
      }
      pointerElement.classList.add("active");
    }

    function renderFrame(timeStamp) {
      if (!enabled || !pointerElement) {
        return;
      }

      var centerX = global.innerWidth / 2;
      var centerY = global.innerHeight / 2;
      var sensitivityOffset = (pointerState.sensitivity - 5) * 0.032;
      var adjustedTargetX = targetX + (targetX - centerX) * sensitivityOffset;
      var adjustedTargetY = targetY + (targetY - centerY) * sensitivityOffset;

      if (WiiApp.forecast && WiiApp.forecast.isRainActive()) {
        adjustedTargetY += WiiApp.forecast.getRainPull();
      }

      var followStrength = 0.34 - pointerState.smoothing * 0.0035;

      pointerX += (adjustedTargetX - pointerX) * followStrength;
      pointerY += (adjustedTargetY - pointerY) * followStrength;

      pointerX = clampNumber(pointerX, 0, global.innerWidth);
      pointerY = clampNumber(pointerY, 0, global.innerHeight);

      var velocityX = adjustedTargetX - pointerX;

      var wobbleX = Math.sin(timeStamp * 0.006) * pointerState.wobble;
      var wobbleY = Math.cos(timeStamp * 0.005) * pointerState.wobble * 0.5;
      var rotation = pointerState.tilt + velocityX * 0.12;

      pointerElement.style.transform =
        "translate(" +
        (pointerX + wobbleX) +
        "px, " +
        (pointerY + wobbleY) +
        "px) translate(-50%, -50%) rotate(" +
        rotation +
        "deg) scale(" +
        pointerState.size / 100 +
        ")";

      global.requestAnimationFrame(renderFrame);
    }

    function initialize() {
      if (!global.matchMedia || !global.matchMedia("(pointer:fine)").matches) {
        return;
      }

      enabled = true;
      pointerElement = document.createElement("div");
      pointerElement.className = "virtual-pointer";
      document.body.appendChild(pointerElement);
      setModeEnabled(false);

      applyPointerVisuals();

      document.addEventListener("mousemove", onMouseMove, { passive: true });
      document.addEventListener("mouseenter", onMouseEnter, { passive: true });
      document.addEventListener("mouseleave", onMouseLeave, { passive: true });

      global.requestAnimationFrame(renderFrame);
    }

    return {
      initialize: initialize,
      bindControls: bindControls,
      applySetting: applyPointerSetting,
      updateToggleUi: updateToggleUi,
      setEnabled: setModeEnabled,
      isEnabled: function () {
        return pointerModeEnabled;
      },
    };
  }

  function createForecastController() {
    var rainLayer = null;
    var rainActive = false;

    function initialize() {
      rainLayer = document.createElement("div");
      rainLayer.className = "forecast-rain-layer";
      document.body.appendChild(rainLayer);
    }

    function buildRainDrops() {
      if (!rainLayer) {
        return;
      }

      var dropCount = 95;
      rainLayer.innerHTML = "";

      for (var index = 0; index < dropCount; index += 1) {
        var drop = document.createElement("span");
        drop.className = "forecast-raindrop";
        drop.style.left = String(Math.random() * 100) + "vw";
        drop.style.animationDelay = String(Math.random() * 1.1) + "s";
        drop.style.animationDuration = String(0.8 + Math.random() * 0.8) + "s";
        drop.style.opacity = String(0.25 + Math.random() * 0.65);
        rainLayer.appendChild(drop);
      }
    }

    function startRain() {
      if (rainActive) {
        return;
      }

      rainActive = true;
      buildRainDrops();
      document.body.classList.add("forecast-rain-active");
    }

    return {
      initialize: initialize,
      startRain: startRain,
      isRainActive: function () {
        return rainActive;
      },
      getRainPull: function () {
        return rainActive ? 38 : 0;
      },
    };
  }

  var shellStorageKey = "wii-dsi-shell-v1";

  function createShellController() {
    var shellValue = "white";

    function loadShellPreference() {
      try {
        var stored = global.localStorage.getItem(shellStorageKey);
        return stored === "black" ? "black" : "white";
      } catch (error) {
        return "white";
      }
    }

    function saveShellPreference(value) {
      try {
        global.localStorage.setItem(shellStorageKey, value);
      } catch (error) {
        return;
      }
    }

    function applyShell(value) {
      shellValue = value === "black" ? "black" : "white";
      document.body.classList.toggle("dsi-shell-black", shellValue === "black");
    }

    function updateToggleUi(viewRoot) {
      var scope = viewRoot && viewRoot.length ? viewRoot : $(document);
      var button = scope.find(".js-shell-toggle");
      if (!button.length) {
        return;
      }

      button.attr("data-shell-value", shellValue);
      button
        .find(".js-shell-toggle-label")
        .text(
          shellValue === "white"
            ? "Switch to Black DSi"
            : "Switch to White DSi",
        );
    }

    function toggle(viewRoot) {
      applyShell(shellValue === "white" ? "black" : "white");
      saveShellPreference(shellValue);
      updateToggleUi(viewRoot);
    }

    function initialize() {
      applyShell(loadShellPreference());
    }

    return {
      initialize: initialize,
      toggle: toggle,
      updateToggleUi: updateToggleUi,
    };
  }

  function triggerHaptic(durationMs) {
    if (!global.matchMedia || !global.matchMedia("(pointer:coarse)").matches) {
      return;
    }
    if (typeof navigator.vibrate !== "function") {
      return;
    }
    try {
      navigator.vibrate(durationMs);
    } catch (error) {
      return;
    }
  }

  var channelStatusCache = {};

  function getUrlOrigin(urlValue) {
    try {
      return new URL(urlValue, global.location.origin).origin;
    } catch (error) {
      return null;
    }
  }

  function pingChannelOrigin(originUrl, onResult) {
    if (channelStatusCache[originUrl]) {
      onResult(channelStatusCache[originUrl]);
      return;
    }

    var settled = false;
    var probe = new Image();
    var timer = setTimeout(function () {
      settle("unknown");
    }, 4000);

    function settle(status) {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      channelStatusCache[originUrl] = status;
      onResult(status);
    }

    // ponytail: an <img> load/error is a reachability heuristic, not a real
    // health check - a service that 404s its favicon still reads "offline".
    // Upgrade path: a tiny status endpoint per service if this gets noisy.
    probe.onload = function () {
      settle("online");
    };
    probe.onerror = function () {
      settle("offline");
    };
    probe.src = originUrl + "/favicon.ico?_=" + Date.now();
  }

  function refreshChannelStatus() {
    $(".ds-channel-card.direct-link[data-url], .channel-icon.occupied > .hover[data-url]").each(
      function () {
        var element = $(this);
        var tile = element.hasClass("ds-channel-card")
          ? element
          : element.closest(".channel-icon");
        if (!tile.length) {
          return;
        }

        var origin = getUrlOrigin(element.attr("data-url"));
        if (!origin) {
          return;
        }

        var dot = tile.children(".channel-status-dot");
        if (!dot.length) {
          dot = $(
            '<span class="channel-status-dot" aria-hidden="true"></span>',
          );
          tile.append(dot);
        }
        dot.attr("data-status", "checking");

        pingChannelOrigin(origin, function (status) {
          dot.attr("data-status", status);
        });
      },
    );
  }

  function buildDsCardMarkup(channel) {
    var cardBgAttr = channel.cardBg
      ? ' data-card-bg="' + channel.cardBg + '"'
      : "";

    return (
      '<a href="#" class="ds-channel-card direct-link js-hover-sound"' +
      ' data-url="' +
      channel.url +
      '"' +
      ' data-preview="' +
      channel.topPreview +
      '"' +
      ' data-preview-bg="' +
      channel.previewBg +
      '"' +
      cardBgAttr +
      ">" +
      '<span class="ds-card-kicker">' +
      channel.kicker +
      "</span>" +
      '<div class="ds-card-preview" aria-hidden="true"><img src="' +
      channel.thumb +
      '" alt="" /></div>' +
      "<strong>" +
      channel.title +
      "</strong>" +
      '<span class="ds-card-desc">' +
      channel.desc +
      "</span>" +
      "</a>"
    );
  }

  function renderDsChannels() {
    var carousel = $(".ds-carousel").first();
    if (!carousel.length || !config.channels || carousel.data("_channelsRendered")) {
      return;
    }

    var markup = "";
    for (var index = 0; index < config.channels.length; index += 1) {
      markup += buildDsCardMarkup(config.channels[index]);
    }

    carousel.append(markup);
    carousel.data("_channelsRendered", true);
  }

  var pointerController = createPointerController();
  var forecastController = createForecastController();
  var shellController = createShellController();
  WiiApp.pointer = pointerController;
  WiiApp.forecast = forecastController;
  WiiApp.shell = shellController;
  WiiApp.haptics = {
    tap: function () {
      triggerHaptic(12);
    },
    nudge: function () {
      triggerHaptic(6);
    },
  };
  WiiApp.channelStatus = {
    refresh: refreshChannelStatus,
  };

  WiiApp.utils = {
    delay: (function () {
      var timer = 0;
      return function (callback, milliseconds) {
        clearTimeout(timer);
        timer = setTimeout(callback, milliseconds);
      };
    })(),
    getFormattedDate: function () {
      var weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      var currentDate = new Date();

      return (
        weekdayNames[currentDate.getDay()] +
        " " +
        (currentDate.getMonth() + 1) +
        "/" +
        currentDate.getDate()
      );
    },
    normalizeSafeUrl: function (urlValue) {
      if (!urlValue || typeof urlValue !== "string") {
        return null;
      }

      try {
        var parsedUrl = new URL(urlValue, global.location.origin);
        var protocolAllowed =
          config.navigation.allowedProtocols.indexOf(parsedUrl.protocol) !== -1;
        var hostAllowed =
          parsedUrl.host === global.location.host ||
          config.navigation.allowedHosts.indexOf(parsedUrl.host) !== -1;

        if (!protocolAllowed || !hostAllowed) {
          return null;
        }

        return parsedUrl.href;
      } catch (error) {
        return null;
      }
    },
    navigateTo: function (urlValue) {
      var safeUrl = WiiApp.utils.normalizeSafeUrl(urlValue);
      if (!safeUrl) {
        return false;
      }

      global.location.assign(safeUrl);
      return true;
    },
  };

  function openChannelSplash(channelElement) {
    var centerX = channelElement.offset().left + channelElement.width() / 2;
    var centerY = channelElement.offset().top + channelElement.height() / 2;

    $(config.mainMenuSelector).css({
      "transform-origin": centerX + "px " + centerY + "px 0px",
    });

    WiiApp.splash.applySplashFromChannelElement(channelElement);

    $(config.mainMenuSelector).addClass(config.bodyChannelSplashClass);
    $("body").addClass(config.bodyChannelSplashClass);

    WiiApp.utils.delay(function () {
      $("body").removeClass(config.splashSwitchClass);
    }, 900);
  }

  function closeChannelSplash() {
    $(config.mainMenuSelector).removeClass(config.bodyChannelSplashClass);
    $("body").removeClass(config.bodyChannelSplashClass);
    $("body").addClass(config.splashSwitchClass);

    WiiApp.splash.resetSelectedChannelUrl();
    WiiApp.splash.clearCustomSplash();

    WiiApp.utils.delay(function () {
      $("body").removeClass(config.splashSwitchClass);
    }, 900);
  }

  function getCenteredDsCard(carouselElement) {
    var carousel = $(carouselElement);
    var cards = carousel.find(".ds-channel-card");
    if (!cards.length) {
      return $();
    }

    var carouselNode = carousel.get(0);
    if (!carouselNode) {
      return cards.first();
    }

    // Compute nearest card based on scrollLeft + clientWidth/2. Using the
    // element offset positions avoids transient bounding rect inconsistencies
    // during fast scrolling or transforms.
    var containerCenter =
      carouselNode.scrollLeft + carouselNode.clientWidth / 2;
    var closestCard = cards.first();
    var closestDistance = Number.POSITIVE_INFINITY;

    cards.each(function () {
      var card = $(this);
      var cardNode = card.get(0);
      if (!cardNode) {
        return;
      }

      var cardCenter = cardNode.offsetLeft + cardNode.offsetWidth / 2;
      var distance = Math.abs(cardCenter - containerCenter);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestCard = card;
      }
    });

    return closestCard;
  }

  function toRgbaFromHex(hexColor, alphaValue) {
    if (
      !hexColor ||
      typeof hexColor !== "string" ||
      hexColor.charAt(0) !== "#"
    ) {
      return "rgba(232, 244, 252, " + alphaValue + ")";
    }

    var normalized = hexColor.slice(1);
    if (normalized.length === 3) {
      normalized =
        normalized.charAt(0) +
        normalized.charAt(0) +
        normalized.charAt(1) +
        normalized.charAt(1) +
        normalized.charAt(2) +
        normalized.charAt(2);
    }

    if (normalized.length !== 6) {
      return "rgba(232, 244, 252, " + alphaValue + ")";
    }

    var red = parseInt(normalized.slice(0, 2), 16);
    var green = parseInt(normalized.slice(2, 4), 16);
    var blue = parseInt(normalized.slice(4, 6), 16);
    return "rgba(" + red + ", " + green + ", " + blue + ", " + alphaValue + ")";
  }

  function applyDsCardVisualTheme(carouselElement) {
    var cards = $(carouselElement).find(".ds-channel-card");
    cards.each(function () {
      var card = $(this);
      var cardNode = card.get(0);
      var baseColor = card.data("previewBg") || "#58b7e7";
      var cardColor = card.data("cardBg") || baseColor;
      if (!cardNode || !cardNode.style) {
        return;
      }
      cardNode.style.setProperty("--ds-card-bg-solid", cardColor);
      cardNode.style.setProperty("--ds-card-bg", toRgbaFromHex(cardColor, 1));
      cardNode.style.setProperty(
        "--ds-card-bg-soft",
        toRgbaFromHex(cardColor, 1),
      );
      cardNode.style.setProperty(
        "--ds-card-border",
        toRgbaFromHex(cardColor, 0.6),
      );
    });
  }

  function syncDsCardDepth(carouselElement, activeIndex) {
    var carousel = $(carouselElement);
    var cards = carousel.find(".ds-channel-card");
    if (!cards.length || activeIndex < 0) {
      return;
    }

    cards.removeClass("is-active is-prev is-next is-far");
    cards.each(function (index) {
      var card = $(this);
      var distance = Math.abs(index - activeIndex);
      card.attr("aria-current", index === activeIndex ? "true" : "false");
      if (distance === 0) {
        card.addClass("is-active");
        return;
      }
      if (distance === 1) {
        card.addClass(index < activeIndex ? "is-prev" : "is-next");
        return;
      }
      card.addClass("is-far");
    });
  }

  function syncDsSelectionDialog(cardElement) {
    var card = $(cardElement);
    if (!card.length) {
      return;
    }

    var shell = card.closest(".ds-mobile-shell");
    var dialogName = shell.find(".ds-selection-name");
    if (!dialogName.length) {
      return;
    }

    var title = $.trim(card.find("strong").first().text()) || "Select Channel";
    dialogName.text(title);
  }

  function setDsTopScreenPreview(cardElement, options) {
    var card = $(cardElement);
    var settings = options || {};
    var animateChange = settings.animate !== false;
    if (!card.length) {
      return;
    }

    var shell = card.closest(".ds-mobile-shell");
    var topScreen = shell.find(".ds-top-screen");
    var previewImageElement = shell.find(".ds-top-preview-img");
    if (!topScreen.length) {
      return;
    }

    var previewImage = card.data("preview") || "";
    var previewBackground = card.data("previewBg") || "#1b4a68";
    var title = $.trim(card.find("strong").first().text()) || "Select Channel";
    var topTag =
      $.trim(String(card.data("topTag") || "")) ||
      $.trim(card.find("strong").first().text()) ||
      "DS Menu";
    var hint = "";

    topScreen.find(".ds-brand").text(topTag);
    topScreen.find(".ds-title").text(title);
    topScreen.find(".ds-hint").text(hint);
    syncDsSelectionDialog(card);

    if (previewImage) {
      var topScreenNode = topScreen.get(0);
      var currentPreviewImage = topScreen.attr("data-current-preview") || "";
      topScreen.addClass("has-preview");
      if (topScreenNode && topScreenNode.style) {
        topScreenNode.style.setProperty("--ds-top-app-bg", previewBackground);
        topScreenNode.style.setProperty(
          "--ds-top-preview-bg",
          previewBackground,
        );
      }
      if (!animateChange || currentPreviewImage === previewImage) {
        previewImageElement.stop(true, true).attr("src", previewImage).show();
      } else {
        // Crossfade using a temporary fader image so we dissolve into the next preview
        // without changing layout or the main image element size.
        var previewWrapper = previewImageElement.closest(".ds-top-preview");
        var fader = previewImageElement.clone();
        fader.attr("src", previewImage);
        fader.css({
          position: "absolute",
          left: "50%",
          top: "50%",
          transform: "translate(-50%, -50%)",
          opacity: 0,
          width: previewImageElement.css("width") || "86%",
          height: previewImageElement.css("height") || "86%",
          display: "block",
        });
        previewWrapper.append(fader);
        fader.stop(true, true).animate({ opacity: 1 }, 180, function () {
          // after the fader is fully visible, replace the main image src and remove fader
          previewImageElement.attr("src", previewImage);
          fader.remove();
        });
      }
      topScreen.attr("data-current-preview", previewImage);
      return;
    }

    topScreen.removeClass("has-preview");
    var topScreenFallbackNode = topScreen.get(0);
    if (topScreenFallbackNode && topScreenFallbackNode.style) {
      topScreenFallbackNode.style.setProperty("--ds-top-app-bg", "#1b4a68");
      topScreenFallbackNode.style.setProperty("--ds-top-preview-bg", "#1b4a68");
    }
    topScreen.attr("data-current-preview", "");
    previewImageElement.attr("src", "");
  }

  function syncDsTopScreenFromCarousel(carouselElement, options) {
    var selectedCard = getCenteredDsCard(carouselElement);
    if (!selectedCard.length) {
      return;
    }
    // Cache the active index on the carousel element to provide a stable
    // reference for arrow navigation and to avoid mis-detection during
    // rapid scroll events.
    try {
      var carousel = $(carouselElement);
      var cards = carousel.find(".ds-channel-card");
      var activeIndex = cards.index(selectedCard);
      if (activeIndex >= 0) {
        carousel.data("activeIndex", activeIndex);
        syncDsCardDepth(carouselElement, activeIndex);
      }
    } catch (e) {
      // ignore
    }
    setDsTopScreenPreview(selectedCard, options);
    syncDsDots(carouselElement, selectedCard);
  }

  // Find which card is currently centered in the carousel viewport
  function findCenteredCardIndex(carouselElement) {
    var carousel = $(carouselElement);
    var carouselNode = carouselElement.nodeType
      ? carouselElement
      : carousel.get(0);
    var cards = carousel.find(".ds-channel-card");
    if (!cards.length || !carouselNode) return -1;

    var containerCenter =
      carouselNode.scrollLeft + carouselNode.clientWidth / 2;
    var closestIdx = -1;
    var closestDist = Number.POSITIVE_INFINITY;

    cards.each(function (idx) {
      var cardCenter = this.offsetLeft + this.offsetWidth / 2;
      var dist = Math.abs(cardCenter - containerCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });

    return closestIdx;
  }

  // Scroll carousel to center a specific card by index
  function scrollToCardByIndex(carouselElement, cardIndex) {
    var carousel = $(carouselElement);
    var cards = carousel.find(".ds-channel-card");
    if (cardIndex < 0 || cardIndex >= cards.length) return;

    var targetCard = cards.eq(cardIndex);
    var targetNode = targetCard.get(0);
    var carouselNode = carouselElement.nodeType
      ? carouselElement
      : carousel.get(0);

    if (!targetNode || !carouselNode) return;

    // Calculate the left scroll position to center this card
    var targetCardCenter = targetNode.offsetLeft + targetNode.offsetWidth / 2;
    var targetScrollLeft = targetCardCenter - carouselNode.clientWidth / 2;

    // Clamp to valid scroll range
    targetScrollLeft = Math.max(
      0,
      Math.min(
        carouselNode.scrollWidth - carouselNode.clientWidth,
        targetScrollLeft,
      ),
    );

    // Scroll smoothly
    carouselNode.scrollTo({
      left: targetScrollLeft,
      behavior: "smooth",
    });
  }

  // Update all visual state (depth, dots, top preview) based on centered card
  function updateCarouselVisuals(carouselElement) {
    var carousel = $(carouselElement);
    var centeredIdx = findCenteredCardIndex(carouselElement);
    if (centeredIdx < 0) return;

    var cards = carousel.find(".ds-channel-card");
    var centeredCard = cards.eq(centeredIdx);

    // Update card depth classes (is-active, is-prev, is-next, is-far) using index
    syncDsCardDepth(carouselElement, centeredIdx);

    // Update dots
    syncDsDots(carouselElement, centeredCard);

    // Update top screen preview
    setDsTopScreenPreview(centeredCard, { animate: true });

    // Cache the index
    carousel.data("centeredIndex", centeredIdx);
  }

  // Initialize snap and scroll behavior for a carousel
  function initializeDsCarousel(carousel) {
    var carouselNode = carousel.get(0);
    if (!carouselNode || carousel.data("_initialized")) return;

    carousel.data("_initialized", true);

    // Initialize visuals
    applyDsCardVisualTheme(carousel);
    ensureDsDots(carousel);
    updateCarouselVisuals(carouselNode);

    // Update visuals on scroll (during user interaction)
    function onCarouselScroll() {
      updateCarouselVisuals(carouselNode);
    }

    // Remove any existing listeners to prevent duplicates
    carouselNode.removeEventListener("scroll", onCarouselScroll);
    carouselNode.removeEventListener("scrollend", arguments.callee);

    // Use both 'scroll' for live updates and 'scrollend' for final state
    carouselNode.addEventListener("scroll", onCarouselScroll, {
      passive: true,
    });
    carouselNode.addEventListener(
      "scrollend",
      function onScrollEnd() {
        // When scroll ends, find nearest card and snap to it
        var centeredIdx = findCenteredCardIndex(carouselNode);
        if (centeredIdx >= 0) {
          scrollToCardByIndex(carouselNode, centeredIdx);
          // Update visuals after snap completes
          setTimeout(function () {
            updateCarouselVisuals(carouselNode);
          }, 350);
        }
      },
      { passive: true },
    );
  }

  function ensureDsDots(carouselElement) {
    var carousel = $(carouselElement);
    var shell = carousel.closest(".ds-lower-screen");
    var dotsContainer = shell.find(".ds-carousel-dots");
    var cards = carousel.find(".ds-channel-card");

    if (!dotsContainer.length || !cards.length) {
      return;
    }

    if (dotsContainer.find(".ds-dot").length === cards.length) {
      return;
    }

    dotsContainer.empty();
    cards.each(function (index) {
      var dot = $("<button></button>")
        .addClass("ds-dot")
        .attr("type", "button")
        .attr("data-index", index)
        .attr("aria-label", "Go to channel " + (index + 1));
      dotsContainer.append(dot);
    });
  }

  function syncDsDots(carouselElement, selectedCard) {
    var carousel = $(carouselElement);
    var cards = carousel.find(".ds-channel-card");
    if (!cards.length) {
      return;
    }

    var activeCard =
      selectedCard && selectedCard.length
        ? selectedCard
        : getCenteredDsCard(carouselElement);
    var activeIndex = cards.index(activeCard);
    if (activeIndex < 0) {
      return;
    }

    var dotsContainer = carousel
      .closest(".ds-lower-screen")
      .find(".ds-carousel-dots");
    dotsContainer.find(".ds-dot").removeClass("active");
    dotsContainer
      .find('.ds-dot[data-index="' + activeIndex + '"]')
      .addClass("active");
  }

  function getActiveDsIndex(carouselElement) {
    var carousel = $(carouselElement);
    var cards = carousel.find(".ds-channel-card");
    if (!cards.length) {
      return -1;
    }

    var storedIndex = carousel.data("activeIndex");
    if (
      typeof storedIndex === "number" &&
      storedIndex >= 0 &&
      storedIndex < cards.length
    ) {
      return storedIndex;
    }

    var activeCard = getCenteredDsCard(carouselElement);
    return cards.index(activeCard);
  }

  function scrollDsToCard(carouselElement, cardIndex) {
    var carousel = $(carouselElement);
    var carouselNode = carousel.get(0);
    var cards = carousel.find(".ds-channel-card");
    var targetCard = cards.eq(cardIndex);
    if (!targetCard.length || !carouselNode) {
      return;
    }

    // Compute the left scroll position using the card's offset within the
    // scroll container. This is more robust than jQuery.position() when the
    // carousel includes pseudo-elements or gaps, and fixes issues selecting
    // the very first/last cards.
    var targetNode = targetCard.get(0);
    var cardOffsetLeft =
      typeof targetNode.offsetLeft === "number"
        ? targetNode.offsetLeft
        : targetCard.position().left;
    var visibleCenterOffset =
      (carouselNode.clientWidth - targetNode.offsetWidth) / 2;
    var targetLeft = Math.max(
      0,
      Math.min(
        carouselNode.scrollWidth - carouselNode.clientWidth,
        cardOffsetLeft - visibleCenterOffset,
      ),
    );

    if (typeof carouselNode.scrollTo === "function") {
      carouselNode.scrollTo({
        left: targetLeft,
        behavior: "smooth",
      });
      return;
    }

    carousel.stop().animate({ scrollLeft: targetLeft }, 180);
  }

  function wireUiEvents() {
    $("body").on("mouseenter", ".js-hover-sound", function () {
      WiiApp.audio.hover();
    });

    $("body").on("click", ".js-zip-sound", function () {
      WiiApp.audio.zip();
    });

    $("body").on("click", ".occupied .hover", function () {
      openChannelSplash($(this));
    });

    $("body").on("click", ".direct-link", function (event) {
      event.preventDefault();
      WiiApp.audio.select();
      WiiApp.haptics.tap();

      var targetUrl = $(this).data("url");
      WiiApp.utils.navigateTo(targetUrl);
    });

    $("body").on("click", ".js-shell-toggle", function (event) {
      event.preventDefault();
      WiiApp.audio.select();
      WiiApp.haptics.tap();
      WiiApp.shell.toggle($(this).closest(".settings-main-dsi"));
    });

    $("body").on("click", ".menu-btn", function (event) {
      event.preventDefault();
      WiiApp.audio.back();
      closeChannelSplash();
    });

    $("body").on("click", ".start-btn", function (event) {
      event.preventDefault();
      WiiApp.audio.select();

      var selectedUrl = WiiApp.splash.getSelectedChannelUrl();
      WiiApp.utils.navigateTo(selectedUrl);
    });

    $("body").on("click", ".screen-message", function () {
      $(".screen-message").addClass("hidden");
    });

    $("body").on("click", "#pointer-enhance-toggle", function (event) {
      event.preventDefault();
      var nextEnabled = !WiiApp.pointer.isEnabled();
      WiiApp.pointer.setEnabled(nextEnabled);
      WiiApp.pointer.updateToggleUi($(this).closest(".settings-lab"));
      WiiApp.audio.select();
    });

    $("body").on("input", ".sensor-range", function () {
      var targetSelector = $(this).data("target");
      var unit = $(this).data("unit") || "";
      var value = String($(this).val());
      var controlId = $(this).attr("id");

      if (!targetSelector) {
        return;
      }

      $(targetSelector).text(value + unit);

      if (controlId === "sensor-sensitivity") {
        WiiApp.pointer.applySetting("sensitivity", value);
      }
      if (controlId === "sensor-tilt") {
        WiiApp.pointer.applySetting("tilt", value);
      }
      if (controlId === "pointer-size") {
        WiiApp.pointer.applySetting("size", value);
      }
      if (controlId === "pointer-smoothing") {
        WiiApp.pointer.applySetting("smoothing", value);
      }
      if (controlId === "pointer-wobble") {
        WiiApp.pointer.applySetting("wobble", value);
      }
      if (controlId === "pointer-trail") {
        WiiApp.pointer.applySetting("trail", value);
      }
    });

    $("body").on("click", ".weather-pill", function (event) {
      event.preventDefault();
      var theme = $(this).data("theme") || "clear";
      var settingsView = $(this).closest(".settings-lab");

      $(this).siblings(".weather-pill").removeClass("active");
      $(this).addClass("active");

      settingsView.removeClass("theme-cloudy theme-aurora");
      if (theme === "cloudy") {
        settingsView.addClass("theme-cloudy");
      }
      if (theme === "aurora") {
        settingsView.addClass("theme-aurora");
      }
    });

    $("body").on("click", ".disc-action", function (event) {
      event.preventDefault();
      WiiApp.audio.select();

      var containerCard = $(this).closest(".settings-lab-card");
      containerCard.addClass("spin-up");

      setTimeout(function () {
        containerCard.removeClass("spin-up");
      }, 1800);
    });

    $("body").on("click", ".js-settings-shuffle", function (event) {
      event.preventDefault();
      WiiApp.audio.select();

      var settingsRoot = $(this).closest(".settings-main-dsi");
      if (!settingsRoot.length) {
        return;
      }

      var themes = ["", "dsi-theme-sunset", "dsi-theme-lime"];
      var currentIndex = Number(settingsRoot.attr("data-theme-index")) || 0;
      var nextIndex = (currentIndex + 1) % themes.length;

      settingsRoot.removeClass("dsi-theme-sunset dsi-theme-lime");
      if (themes[nextIndex]) {
        settingsRoot.addClass(themes[nextIndex]);
      }
      settingsRoot.attr("data-theme-index", String(nextIndex));
    });

    $("body").on("click", ".js-settings-chime", function (event) {
      event.preventDefault();
      WiiApp.audio.hover();
      WiiApp.audio.select();

      var settingsRoot = $(this).closest(".settings-main-dsi");
      if (!settingsRoot.length) {
        return;
      }

      settingsRoot.removeClass("dsi-party");
      setTimeout(function () {
        settingsRoot.addClass("dsi-party");
        setTimeout(function () {
          settingsRoot.removeClass("dsi-party");
        }, 460);
      }, 1);
    });

    $("body").on("click", ".forecast-start", function (event) {
      event.preventDefault();
      WiiApp.audio.select();
      WiiApp.forecast.startRain();

      if (!WiiApp.pointer.isEnabled()) {
        WiiApp.pointer.setEnabled(true);
        WiiApp.pointer.updateToggleUi($(this).closest(".settings-lab"));
      }
    });

    $("body").on("click", ".ds-arrow-btn", function (event) {
      event.preventDefault();
      WiiApp.audio.select();
      WiiApp.haptics.nudge();

      var direction = Number($(this).data("dir")) || 1;
      var carousel = $(this).closest(".ds-bottom-shell").find(".ds-carousel");
      if (!carousel.length) {
        return;
      }

      var carouselNode = carousel.get(0);
      var cards = carousel.find(".ds-channel-card");
      if (!cards.length) {
        return;
      }

      // Find the currently centered card
      var currentCenteredIdx = findCenteredCardIndex(carouselNode);
      if (currentCenteredIdx < 0) {
        currentCenteredIdx = 0;
      }

      // Calculate next index
      var nextIdx = currentCenteredIdx + direction;
      nextIdx = Math.max(0, Math.min(cards.length - 1, nextIdx));

      // Scroll to and select the next card
      scrollToCardByIndex(carouselNode, nextIdx);

      // Update visuals after a brief delay to let scroll finish
      setTimeout(function () {
        updateCarouselVisuals(carouselNode);
      }, 150);
    });

    $("body").on("click", ".ds-channel-card", function () {
      var card = $(this);
      var carousel = card.closest(".ds-carousel");
      if (!carousel.length) {
        return;
      }

      var carouselNode = carousel.get(0);
      var cards = carousel.find(".ds-channel-card");
      var targetIndex = cards.index(card);
      if (targetIndex < 0) {
        return;
      }

      scrollToCardByIndex(carouselNode, targetIndex);
      setTimeout(function () {
        updateCarouselVisuals(carouselNode);
      }, 150);
    });

    $("body").on("click", ".ds-dot", function (event) {
      event.preventDefault();
      WiiApp.haptics.nudge();
      var dot = $(this);
      var cardIndex = Number(dot.data("index"));
      var carousel = dot.closest(".ds-lower-screen").find(".ds-carousel");
      if (!carousel.length) {
        return;
      }

      var carouselNode = carousel.get(0);
      scrollToCardByIndex(carouselNode, cardIndex);
      setTimeout(function () {
        updateCarouselVisuals(carouselNode);
      }, 150);
    });
  }

  WiiApp.mobileDs = {
    syncPreview: function () {
      renderDsChannels();
      var carousel = $(".ds-carousel").first();
      if (!carousel.length) {
        return;
      }
      applyDsCardVisualTheme(carousel);
      ensureDsDots(carousel);
      // Initialize carousel if not already done
      if (!carousel.data("_initialized")) {
        initializeDsCarousel(carousel);
      }
      syncDsTopScreenFromCarousel(carousel);
      // Ensure scroll event is firing properly by updating visuals
      updateCarouselVisuals(carousel.get(0));
      refreshChannelStatus();
    },
  };

  $(document).ready(function () {
    shellController.initialize();
    pointerController.initialize();
    forecastController.initialize();
    wireUiEvents();
    WiiApp.views.initialize();
    // Initialize carousel controllers for each ds-carousel instance
    $(".ds-carousel").each(function () {
      try {
        initializeDsCarousel($(this));
      } catch (e) {}
    });
  });
})(window);
