// XómGem – pause every Cocos sound while a full-screen ad is on screen (called from AdMobBridge.m).
// Note: resumeAll() also resumes sounds a game had paused itself. Ads only show on the street (entering a game,
// Settings) or on a trial result screen, where games keep nothing paused, so this is acceptable for now.
#include "audio/include/AudioEngine.h"

extern "C" void XGAdAudioPause(void) { cc::AudioEngine::pauseAll(); }
extern "C" void XGAdAudioResume(void) { cc::AudioEngine::resumeAll(); }
