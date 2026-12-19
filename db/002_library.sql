CREATE TABLE books (
 id integer generated always as identity primary key,
 class_id int references classes not null,
 title text not null, edition text not null, language text not null, subject text not null,
 shared boolean not null default false, created_at timestamptz default now()
);
CREATE TABLE pages (
 book int references books on delete cascade,
 page int not null, body text not null,
 primary key(book,page)
);
CREATE TABLE passages (
 id integer generated always as identity primary key,
 book int not null,page int not null,body text not null,
 embedding vector(384) not null,
 foreign key(book,page) references pages on delete cascade
);
CREATE INDEX passages_book ON passages(book);
ALTER TABLE reels ADD COLUMN passage integer references passages on delete set null;
ALTER TABLE reels ADD COLUMN citation text;
