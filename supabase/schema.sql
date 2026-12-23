-- Game data model. Deployment access configuration is not included.
create table rooms (
 id uuid primary key default gen_random_uuid(),
 code text not null unique check (code ~ '^[A-Z]{4}$'),
 host_id uuid not null,
 status text not null default 'lobby' check (status in ('lobby','drafting','voting','results')),
 prompt_id text,
 prompt_text text,
 category text,
 rounds integer not null default 3 check (rounds between 1 and 10),
 turn_timer_sec integer not null default 30 check (turn_timer_sec > 0),
 draft_mode text not null default 'snake' check (draft_mode in ('snake','linear')),
 turn_order jsonb not null default '[]'::jsonb check (jsonb_typeof(turn_order) = 'array'),
 current_turn_index integer not null default 0 check (current_turn_index >= 0),
 turn_expires_at timestamptz,
 created_at timestamptz not null default now()
);
create table players (
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references rooms(id) on delete cascade,
 name text not null,
 avatar text not null default '😎',
 is_host boolean not null default false,
 is_bot boolean not null default false,
 is_ready boolean not null default false,
 joined_at timestamptz not null default now(),
 unique(room_id,id)
);
alter table rooms add constraint rooms_host_fk foreign key (id,host_id)
 references players(room_id,id) deferrable initially deferred;
create table picks (
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references rooms(id) on delete cascade,
 player_id uuid not null,
 round_number integer not null check (round_number > 0),
 pick_number integer not null check (pick_number > 0),
 text text not null check (length(trim(text)) between 1 and 80),
 created_at timestamptz not null default now(),
 foreign key (room_id,player_id) references players(room_id,id) on delete cascade,
 unique(room_id,pick_number)
);
create unique index picks_room_lower_text on picks(room_id,lower(text));
create table votes (
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references rooms(id) on delete cascade,
 voter_id uuid not null,
 target_player_id uuid not null,
 created_at timestamptz not null default now(),
 foreign key (room_id,voter_id) references players(room_id,id) on delete cascade,
 foreign key (room_id,target_player_id) references players(room_id,id) on delete cascade,
 unique(room_id,voter_id),
 check (voter_id <> target_player_id)
);
