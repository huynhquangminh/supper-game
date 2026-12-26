cmake_minimum_required(VERSION 3.8)

set(CMAKE_SYSTEM_NAME iOS)
set(APP_NAME "XomGem"  CACHE STRING "Project Name")

project(${APP_NAME} CXX)

set(CC_PROJECT_DIR ${CMAKE_CURRENT_LIST_DIR})
set(CC_UI_RESOURCES)
set(CC_PROJ_SOURCES)
set(CC_ASSET_FILES)
set(CC_COMMON_SOURCES)
set(CC_ALL_SOURCES)

include(${CC_PROJECT_DIR}/../common/CMakeLists.txt)
set(EXECUTABLE_NAME ${APP_NAME}-mobile)

cc_ios_before_target(${EXECUTABLE_NAME})

# ---- XómGem: Google AdMob (ads step 2, 2026-12-05) ----
# SDK: libs/GoogleMobileAds.xcframework + libs/UserMessagingPlatform.xcframework (googlemobileadssdkios.zip, v13.13.0).
# Both are STATIC frameworks (checked 2026-12-05): linked only, not embedded. GoogleMobileAds contains Swift code, so the
# Swift runtime libraries are linked through library search paths (our app has no Swift file; same effect as Google's
# GoogleMobileAdsPlaceholder.swift). System frameworks come from the SDK module map (@import, -fmodules).
# Without the SDK folder the app still builds (no AdMob; JS gets no answer and opens the game after a short timeout).
set(XG_ADMOB_DIR ${CC_PROJECT_DIR}/admob)
set(XG_ADMOB_LIBS ${CC_PROJECT_DIR}/libs)
set(XG_GMA_SLICE ${XG_ADMOB_LIBS}/GoogleMobileAds.xcframework/ios-arm64)
set(XG_UMP_SLICE ${XG_ADMOB_LIBS}/UserMessagingPlatform.xcframework/ios-arm64)
set(XG_GMA_FW ${XG_GMA_SLICE}/GoogleMobileAds.framework)
set(XG_UMP_FW ${XG_UMP_SLICE}/UserMessagingPlatform.framework)
if(EXISTS ${XG_GMA_FW} AND EXISTS ${XG_UMP_FW})
    set(XG_HAS_ADMOB ON)
    list(APPEND CC_ALL_SOURCES
        ${XG_ADMOB_DIR}/AdMobBridge.h
        ${XG_ADMOB_DIR}/AdMobBridge.m
        ${XG_ADMOB_DIR}/AdAudio.mm
    )
    set_source_files_properties(${XG_ADMOB_DIR}/AdMobBridge.m PROPERTIES COMPILE_FLAGS "-fobjc-arc -fmodules")
else()
    set(XG_HAS_ADMOB OFF)
    message(WARNING "XomGem: AdMob SDK not found in ${XG_ADMOB_LIBS} - building without ads")
endif()

# ---- XómGem: privacy manifest + Info.plist texts in Vietnamese / English (2026-12-26) ----
# PrivacyInfo.xcprivacy = Cocos engine + the 2 static Google SDKs (static frameworks do not bring their own into the app).
# No NSPrivacyTracking / NSPrivacyTrackingDomains keys, same as Google's own files: "true" + empty domain list is rejected (ITMS-91064).
# Updating the SDK: merge its PrivacyInfo.xcprivacy again. Added to CC_UI_RESOURCES so they are copied into the app.
set(XG_RESOURCES
    ${CC_PROJECT_DIR}/PrivacyInfo.xcprivacy
    ${CC_PROJECT_DIR}/vi.lproj/InfoPlist.strings
    ${CC_PROJECT_DIR}/en.lproj/InfoPlist.strings
)
list(APPEND CC_UI_RESOURCES ${XG_RESOURCES})
list(APPEND CC_ALL_SOURCES ${XG_RESOURCES})

add_executable(${EXECUTABLE_NAME} ${CC_ALL_SOURCES})
cc_ios_after_target(${EXECUTABLE_NAME})

# iPhone only (user 2026-12-26). Cocos sets "1,2" (iPhone + iPad) inside cc_ios_after_target, so this must come after it.
set(CMAKE_XCODE_ATTRIBUTE_TARGETED_DEVICE_FAMILY "1")
set_target_properties(${EXECUTABLE_NAME} PROPERTIES XCODE_ATTRIBUTE_TARGETED_DEVICE_FAMILY "1")

if(XG_HAS_ADMOB)
    target_compile_definitions(${EXECUTABLE_NAME} PRIVATE XG_HAS_ADMOB=1)
    target_include_directories(${EXECUTABLE_NAME} PRIVATE ${XG_ADMOB_DIR})
    target_link_libraries(${EXECUTABLE_NAME} ${XG_GMA_FW} ${XG_UMP_FW}
        "-framework AppTrackingTransparency"
        # Google asks for -ObjC (load the SDK's Objective-C categories); force_load does that for the 2 SDKs only,
        # without pulling every object of Cocos' own static libraries into the app.
        "-Wl,-force_load,${XG_GMA_FW}/GoogleMobileAds"
        "-Wl,-force_load,${XG_UMP_FW}/UserMessagingPlatform"
        "-L$(SDKROOT)/usr/lib/swift"
        # NOT $(TOOLCHAIN_DIR): with the separate "Metal Toolchain" component installed it points at the Metal
        # toolchain (no Swift libs) -> "Undefined symbols __swift_FORCE_LOAD_$_swiftCompatibility51" (2026-12-05).
        "-L$(DEVELOPER_DIR)/Toolchains/XcodeDefault.xctoolchain/usr/lib/swift/$(PLATFORM_NAME)"
    )
    set_target_properties(${EXECUTABLE_NAME} PROPERTIES
        XCODE_ATTRIBUTE_FRAMEWORK_SEARCH_PATHS "${XG_GMA_SLICE} ${XG_UMP_SLICE}"
        XCODE_ATTRIBUTE_LD_RUNPATH_SEARCH_PATHS "/usr/lib/swift @executable_path/Frameworks"
    )
endif()
