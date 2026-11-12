#import <Foundation/Foundation.h>
#import <Capacitor/Capacitor.h>

/* Capacitor 3–7 uyumlu yerel eklenti köprüsü.
   Swift sınıfı (GameCenterPlugin) bu makro ile JS tarafına kaydedilir. */
CAP_PLUGIN(GameCenterPlugin, "GameCenter",
           CAP_PLUGIN_METHOD(authenticate, CAPPluginReturnPromise);
           CAP_PLUGIN_METHOD(isAuthenticated, CAPPluginReturnPromise);
           CAP_PLUGIN_METHOD(save, CAPPluginReturnPromise);
           CAP_PLUGIN_METHOD(load, CAPPluginReturnPromise);
           CAP_PLUGIN_METHOD(submitScore, CAPPluginReturnPromise);
           CAP_PLUGIN_METHOD(showBoard, CAPPluginReturnPromise);
)
