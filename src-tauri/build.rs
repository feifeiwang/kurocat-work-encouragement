fn main() {
    println!("cargo:rerun-if-env-changed=KUROCAT_YY_THUNKS_OBJ");
    println!("cargo:rerun-if-env-changed=KUROCAT_VC_LTL_LIB");
    println!("cargo:rerun-if-env-changed=KUROCAT_WIN7_OLE32_SHIM_OBJ");
    println!("cargo:rerun-if-changed=win7/combase_ole32_shim.obj");
    println!("cargo:rerun-if-changed=win7/combase_ole32_shim_x86.obj");
    println!("cargo:rerun-if-changed=win7/win8_import_thunks.obj");
    #[cfg(feature = "win7")]
    {
        // Upstream builds a binary named `KuroCat`; this fork renamed ours to `KuroCatWork`, and
        // cargo only accepts link arguments for a bin target that actually exists. Keeping the
        // upstream name meant the shims were silently dropped, so the exe still imported
        // combase.dll - absent on Windows 7, where the process then dies before main().
        // Must match `[[bin]] name` in Cargo.toml.
        let bin_name = "KuroCatWork";
        let link_to_bin = |arg: &str| {
            println!("cargo:rustc-link-arg-bin={bin_name}={arg}");
        };

        if let Ok(vc_ltl) = std::env::var("KUROCAT_VC_LTL_LIB") {
            let trimmed = vc_ltl.trim();
            if !trimmed.is_empty() {
                println!("cargo:rustc-link-search=native={}", trimmed);
            }
        }

        // YY-Thunks (https://github.com/Chuyu-Team/YY-Thunks) already forwards ProcessPrng and
        // RoOriginateErrorW, so linking our own win8_import_thunks.obj next to it is a duplicate
        // definition and link.exe aborts with LNK2005 / LNK1169. Our thunks therefore only go in
        // when no YY object was requested; the combase shim always stays because YY-Thunks does not
        // redirect the ole32 exports that Windows 8 moved into combase.dll.
        let yy_thunks = std::env::var("KUROCAT_YY_THUNKS_OBJ")
            .ok()
            .map(|value| value.trim().to_string())
            .filter(|value| !value.is_empty());

        // Objects compiled from src-tauri/win7: combase_ole32_shim reroutes the three classic COM
        // exports that Windows 8 moved out of ole32.dll, and win8_import_thunks forwards the
        // ProcessPrng / RoOriginateErrorW imports that NT 6.1 cannot satisfy.
        let mut link_objs: Vec<String> = Vec::new();
        if let Ok(shim) = std::env::var("KUROCAT_WIN7_OLE32_SHIM_OBJ") {
            for part in shim.split(';') {
                let trimmed = part.trim();
                if !trimmed.is_empty() {
                    link_objs.push(trimmed.to_string());
                }
            }
        }
        // Otherwise pick up whatever was compiled inside src-tauri/win7, so a forgotten environment
        // variable can no longer produce a "Windows 7 build" that Windows 7 cannot load.
        if link_objs.is_empty() {
            let manifest = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
            let arch = std::env::var("CARGO_CFG_TARGET_ARCH").unwrap_or_default();
            for name in [
                "win7/combase_ole32_shim.obj",
                "win7/win8_import_thunks.obj",
                "win7/combase_ole32_shim_x86.obj",
            ] {
                if name.ends_with("_x86.obj") && arch != "x86" {
                    continue;
                }
                if yy_thunks.is_some() && name.contains("win8_import_thunks") {
                    continue;
                }
                let path = manifest.join(name);
                if path.is_file() {
                    link_objs.push(path.display().to_string());
                }
            }
        } else if yy_thunks.is_some() {
            link_objs.retain(|obj| !obj.contains("win8_import_thunks"));
        }
        let has_obj = |needle: &str| link_objs.iter().any(|obj| obj.contains(needle));
        if !has_obj("combase_ole32_shim") {
            println!(
                "cargo:warning=win7 feature is enabled but no combase/ole32 shim object was linked; \
                 the exe keeps importing combase.dll and fails to start on Windows 7. Compile \
                 src-tauri/win7/combase_ole32_shim.c with \
                 `cl /nologo /c /O2 /GS- /Zl combase_ole32_shim.c`, or set KUROCAT_WIN7_OLE32_SHIM_OBJ."
            );
        }
        if yy_thunks.is_none() && !has_obj("win8_import_thunks") {
            println!(
                "cargo:warning=no NT 6.1 thunk object was linked; the exe keeps importing \
                 bcryptprimitives!ProcessPrng and RoOriginateErrorW, which un-patched Windows 7 \
                 installs cannot resolve. Compile src-tauri/win7/win8_import_thunks.c, or set \
                 KUROCAT_YY_THUNKS_OBJ to a YY_Thunks_for_Win7 object instead."
            );
        }
        for obj in &link_objs {
            link_to_bin(obj);
        }

        if let Some(obj) = &yy_thunks {
            link_to_bin(obj);
            link_to_bin("/SUBSYSTEM:WINDOWS,6.01");
        }
    }
    tauri_build::build()
}
