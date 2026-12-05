//! Process level hardening (spec 0003, step 11). The master key lives in this
//! process's memory while the notebook is open, so nothing should be able to
//! write that memory to disk or attach to it.

/// Stops core dumps and, where the OS allows, other processes reading our memory.
/// Called first thing at startup. Failures are ignored: these are extra walls,
/// and the app is no less safe than before if one is missing.
pub fn lock_down() {
    #[cfg(unix)]
    unsafe {
        let none = libc::rlimit {
            rlim_cur: 0,
            rlim_max: 0,
        };
        libc::setrlimit(libc::RLIMIT_CORE, &none);
        #[cfg(target_os = "linux")]
        libc::prctl(libc::PR_SET_DUMPABLE, 0, 0, 0, 0);
    }
}
