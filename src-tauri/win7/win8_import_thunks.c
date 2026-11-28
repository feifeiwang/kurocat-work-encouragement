/*
 * Windows 7 SP1 thunk object for statically imported functions that do not exist on NT 6.1.
 *
 * The dependency graph of a Tauri v2 app ends up with two hard imports that Windows 7 cannot
 * satisfy at load time:
 *
 *   bcryptprimitives.dll!ProcessPrng
 *       Used by the Rust standard library to seed RandomState (HashMap/SipHash keys). Microsoft
 *       documents the export as Windows 7 capable, but the DLL shipped on un-updated SP1 installs
 *       has no such entry point, which is the familiar
 *       "unable to find the entry point ProcessPrng in bcryptprimitives.dll" dialog.
 *
 *   api-ms-win-core-winrt-error-l1-1-0.dll!RoOriginateErrorW
 *       The WinRT API sets are Windows 8 and later only; the contract does not exist on Windows 7,
 *       so the loader refuses to start the process at all.
 *
 * Both forwarders resolve the real entry point on first use and degrade to the Windows 7 era
 * equivalent, so a single binary is loadable from NT 6.1 up to Windows 11:
 *
 *   ProcessPrng      -> bcryptprimitives!ProcessPrng, else advapi32!SystemFunction036 (RtlGenRandom)
 *   RoOriginateErrorW -> the real API when present, else a FALSE return (it only reports an error)
 *
 * Compile for x64 with:
 *   cl /nologo /c /O2 /GS- /Zl /Fo:win8_import_thunks.obj win8_import_thunks.c
 *
 * A 32-bit build additionally needs an MASM companion that publishes the __imp__Name@argc
 * pointers, exactly like combase_ole32_shim_x86.asm does for the ole32 shim.
 */
#include <stddef.h>
#include <stdint.h>

__declspec(dllimport) void* __stdcall GetModuleHandleW(const wchar_t* lpModuleName);
__declspec(dllimport) void* __stdcall LoadLibraryW(const wchar_t* lpLibFileName);
__declspec(dllimport) void* __stdcall GetProcAddress(void* hModule, const char* lpProcName);

typedef int (__stdcall *PFN_GEN_RANDOM)(void* buffer, size_t len);
typedef int (__stdcall *PFN_RO_ORIGinate_ERROR_W)(void* ro_iid, uint32_t error, void* restricted);

static void* thunk_resolve(const wchar_t* library, const char* function) {
    void* module = GetModuleHandleW(library);
    if (!module) {
        module = LoadLibraryW(library);
    }
    if (!module) {
        return 0;
    }
    return GetProcAddress(module, function);
}

int __stdcall ProcessPrng(unsigned char* pbBuffer, size_t cbBuffer) {
    static void* volatile cached = 0;
    PFN_GEN_RANDOM fn = (PFN_GEN_RANDOM)cached;
    if (!fn) {
        fn = (PFN_GEN_RANDOM)thunk_resolve(L"bcryptprimitives.dll", "ProcessPrng");
        if (!fn) {
            /* RtlGenRandom: same (buffer, length) contract, available since Windows 2000. */
            fn = (PFN_GEN_RANDOM)thunk_resolve(L"advapi32.dll", "SystemFunction036");
        }
        if (fn) {
            cached = (void*)fn;
        }
    }
    if (fn) {
        return fn((void*)pbBuffer, cbBuffer);
    }
    return 0;
}

int __stdcall RoOriginateErrorW(void* ro_iid, uint32_t error, void* restricted_description) {
    static void* volatile cached = 0;
    PFN_RO_ORIGinate_ERROR_W fn = (PFN_RO_ORIGinate_ERROR_W)cached;
    if (!fn) {
        fn = (PFN_RO_ORIGinate_ERROR_W)thunk_resolve(L"api-ms-win-core-winrt-error-l1-1-0.dll", "RoOriginateErrorW");
        if (!fn) {
            fn = (PFN_RO_ORIGinate_ERROR_W)thunk_resolve(L"combase.dll", "RoOriginateErrorW");
        }
        if (fn) {
            cached = (void*)fn;
        }
    }
    /*
     * Returning FALSE is the documented "could not create the error object" outcome, which is the
     * truth on Windows 7 - there is no WinRT error store to write into.
     */
    return fn ? fn(ro_iid, error, restricted_description) : 0;
}

#ifndef _M_IX86
const void* const __imp_ProcessPrng = (const void*)ProcessPrng;
const void* const __imp_RoOriginateErrorW = (const void*)RoOriginateErrorW;
#endif
