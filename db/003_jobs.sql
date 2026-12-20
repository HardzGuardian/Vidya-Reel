create table render_jobs (
 id uuid primary key,teacher int not null references accounts, script text not null, language text not null,
 artwork int not null check (artwork between 0 and 6),
 state text not null default 'queued' check(state in ('queued','rendering','failed','ready')),
 attempts int not null default 0,started timestamptz,created_at timestamptz default now()
);
create index pending_renders on render_jobs(state,created_at);
