-- 搜索容错（拼写差一两个字母也能找到）用到 word_similarity()。Neon / Render 都自带这个扩展。
CREATE EXTENSION IF NOT EXISTS pg_trgm;
