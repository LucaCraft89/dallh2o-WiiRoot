(function (global) {
  var WiiApp = (global.WiiApp = global.WiiApp || {});

  WiiApp.config = {
    transitionLength: 300,
    viewsPath: "views/",
    defaultView: "menu",
    allowedViews: [
      "menu",
      "social",
      "settings-main",
      "settings-credits",
      "licenses-temp",
    ],
    dateContainerSelector: ".date",
    splashScreenSelector: ".splash-screen",
    mainMenuSelector: ".main-menu",
    bodyChannelSplashClass: "channel-splash",
    splashSwitchClass: "splash-switch",
    customDomainSplashClass: "custom-domain-splash",
    customProfileSplashClass: "custom-profile-splash",
    profileName: "LucaCraft89",
    profileAvatarUrl: "https://avatars.githubusercontent.com/u/85185929?v=4",
    splashTypes: {
      DOMAIN_HOME: "domain-home",
      PROFILE_SOCIAL: "profile-social",
    },
    audioIds: {
      hover: "hover",
      select: "select",
      zip: "zip",
      back: "back",
      startup: "startup",
      backgroundMusic: "bg-music",
    },
    navigation: {
      allowedProtocols: ["http:", "https:"],
      allowedHosts: [
        "dallh2o.com",
        "link.dallh2o.com",
        "truenas.dallh2o.com",
        "dvr1.dallh2o.com",
        "hassio.dallh2o.com",
        "jellyfin.dallh2o.com",
        "arcane.dallh2o.com",
        "github.com",
        "www.instagram.com",
        "instagram.com",
      ],
    },
  };
})(window);
