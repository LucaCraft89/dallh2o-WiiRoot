(function (global) {
  var WiiApp = (global.WiiApp = global.WiiApp || {});
  var config = WiiApp.config;

  var state = {
    currentView: "default",
    previousView: "default",
  };

  function isAllowedView(viewName) {
    return config.allowedViews.indexOf(viewName) !== -1;
  }

  function preloadImage(url) {
    var image = new Image();
    image.src = url;
  }

  function transitionIn(viewName, transitionName) {
    if (!isAllowedView(viewName)) {
      return;
    }

    if (transitionName !== "fade") {
      loadViewContents(viewName, transitionName);
      return;
    }

    $(".black").addClass("animate").css({ top: "0" });
    setTimeout(function () {
      loadViewContents(viewName, transitionName);
    }, config.transitionLength);
  }

  function transitionOut(viewName, transitionName) {
    if (transitionName !== "fade") {
      return;
    }

    $(".black").removeClass("animate");

    if (viewName === "menu") {
      WiiApp.audio.playBackgroundMusic();
      if (state.previousView === "default") {
        WiiApp.audio.playStartupSound();
      }
    }

    setTimeout(function () {
      $(".black").css({ top: "100vh" });
    }, config.transitionLength);
  }

  function runViewHooks(viewName) {
    if (viewName === "menu") {
      var date = WiiApp.utils.getFormattedDate();
      $(config.dateContainerSelector).html("<span> " + date + "</span>");

      if (WiiApp.mobileDs) {
        setTimeout(function () {
          WiiApp.mobileDs.syncPreview();
        }, 120);
      }
    }

    if (viewName === "social") {
      // When entering the social view, initialize the profile splash so the
      // Start button has a selected channel URL without requiring the user
      // to click the hover element first.
      var profileHover = $(".social-profile-channel .hover").first();
      if (profileHover.length && typeof WiiApp.splash.applySplashFromChannelElement === "function") {
        var centerX = profileHover.offset().left + profileHover.width() / 2;
        var centerY = profileHover.offset().top + profileHover.height() / 2;

        $(config.mainMenuSelector).css({
          "transform-origin": centerX + "px " + centerY + "px 0px",
        });

        WiiApp.splash.applySplashFromChannelElement(profileHover);

        $(config.mainMenuSelector).addClass(config.bodyChannelSplashClass);
        $("body").addClass(config.bodyChannelSplashClass);

        // Mirror the behaviour from openChannelSplash to ensure the UI
        // transition state is consistent.
        WiiApp.utils.delay(function () {
          $("body").removeClass(config.splashSwitchClass);
        }, 900);
      }
    }

    if (
      viewName === "settings-main" ||
      viewName === "settings-credits" ||
      viewName === "licenses-temp"
    ) {
      setTimeout(function () {
        $(".settings-navcontainer").addClass("animate");
        $(".settings-header").addClass("animate");
        $(".settings-footer").addClass("animate");
      }, 300);
    }

    if (viewName === "settings-main" && WiiApp.shell) {
      WiiApp.shell.updateToggleUi($(".settings-main-dsi"));
    }

    if (viewName === "licenses-temp" && WiiApp.pointer) {
      WiiApp.pointer.bindControls($(".settings-lab"));
    }
  }

  function showViewLoadError(viewName) {
    var safeViewName = String(viewName || "unknown").replace(
      /[^a-z0-9\-]/gi,
      "",
    );
    var fallbackHtml = [
      '<div class="main-menu load-error-view">',
      '  <div class="load-error-panel">',
      "    <h2>View Failed To Load</h2>",
      "    <p>Could not load view: " + safeViewName + ".</p>",
      "  </div>",
      "</div>",
    ].join("");

    $(".app").html(fallbackHtml);
    $(".black").removeClass("animate").css({ top: "100vh" });
  }

  function loadViewContents(viewName, transitionName) {
    $(".app").load(
      config.viewsPath + viewName + ".html",
      function (responseText, statusText) {
        if (statusText === "error") {
          showViewLoadError(viewName);
          return;
        }

        setTimeout(function () {
          if (typeof $(".app").imagesLoaded !== "function") {
            runViewHooks(viewName);
            state.currentView = viewName;
            transitionOut(viewName, transitionName);
            return;
          }

          $(".app").imagesLoaded({ background: "*" }, function () {
            runViewHooks(viewName);
            state.currentView = viewName;
            transitionOut(viewName, transitionName);
          });
        }, 100);
      },
    );
  }

  function changeView(viewName, transitionName) {
    if (!isAllowedView(viewName)) {
      return;
    }

    state.previousView = state.currentView;
    transitionIn(viewName, transitionName || "none");
  }

  function initializeViewSystem() {
    $(".black").show();

    $("body").on("click", ".viewchange", function (event) {
      event.preventDefault();
      if (WiiApp.haptics) {
        WiiApp.haptics.tap();
      }
      var viewName = $(this).data("view");
      var transitionName = $(this).data("transition");
      changeView(viewName, transitionName);
    });

    changeView(config.defaultView, "fade");
  }

  WiiApp.views = {
    changeView: changeView,
    preloadImage: preloadImage,
    initialize: initializeViewSystem,
  };
})(window);
