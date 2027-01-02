mod alias_hosts;
mod handle_inertia_requests;
mod static_cache;

pub use alias_hosts::{ALIAS_HOSTS, redirect_alias_hosts};
pub use handle_inertia_requests::HandleInertiaRequests;
pub use static_cache::StaticCache;
