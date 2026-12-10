"use strict";
const CACHE_NAME = "helpdesk-escolar-v2";
const ARQUIVOS = [
    "./", "./index.html", "./style.css", "./storage.js",
    "./app.js", "./favicon.svg", "./manifest.json", "./icon-192.png", "./icon-512.png"
];

self.addEventListener("install", (evento) => {
    evento.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ARQUIVOS)));
    self.skipWaiting();
});
self.addEventListener("activate", (evento) => {
    evento.waitUntil(
        caches.keys().then((nomes) => Promise.all(
            nomes.filter((nome) => nome !== CACHE_NAME).map((nome) => caches.delete(nome))
        ))
    );
    self.clients.claim();
});
self.addEventListener("fetch", (evento) => {
    if (evento.request.method !== "GET") return;
    evento.respondWith(
        caches.match(evento.request).then((arquivoSalvo) => {
            if (arquivoSalvo) return arquivoSalvo;
            return fetch(evento.request).then((resposta) => {
                if (resposta && resposta.ok && new URL(evento.request.url).origin === self.location.origin) {
                    const copia = resposta.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(evento.request, copia));
                }
                return resposta;
            }).catch(() => caches.match("./index.html"));
        })
    );
});
