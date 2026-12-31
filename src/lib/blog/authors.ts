import { autorFabricio } from "@/lib/autor-fabricio";

// Autores do blog. Use a chave no campo `author` do post (ex.: author: fabricio).
export type Author = {
  name: string;
  role: string;
  bio: string;
  avatar?: string; // URL ou caminho em /public. Se vazio, mostra as iniciais.
  linkedin?: string;
  site?: string; // site pessoal, aparece na caixa do autor
};

export const authors: Record<string, Author> = {
  fabricio: {
    name: autorFabricio.nome,
    role: autorFabricio.cargoNoBlogSende,
    bio: autorFabricio.descricao,
    avatar: autorFabricio.foto,
    linkedin: autorFabricio.linkedin,
    site: autorFabricio.site,
  },
  equipe: {
    name: "Equipe Sende",
    role: "Produto e Atendimento",
    bio: "Notícias da plataforma, novidades da API oficial do WhatsApp e boas práticas de quem atende clientes todos os dias.",
  },
};

export const getAuthor = (key?: string): Author => authors[key ?? ""] ?? authors.equipe;

export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
