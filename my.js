(function () {
    'use strict';
    var H = 'http://', HS = 'https://';
    var VOICES = ['Кубик в кубе', 'LostFilm', 'Гоблин', 'Сербин', 'Red Head Sound', 'RHS', 'TVShows', 'Дубляж', 'NewStudio', 'Оригинал'];
    var SOURCES = [
        { id: 'bwa_new', name: 'Новый BWA (основной онлайн)', url: HS + 'app.bwa.ad/online.js', def: true },
        { id: 'omod', name: 'Онлайн Мод (nb557)', url: HS + 'nb557.github.io/plugins/online_mod.js', def: true },
        { id: 'z01', name: 'Z01 Онлайн', url: H + 'z01.online/s.js', def: true }
    ];

    function opt(k, d) { return Lampa.Storage.get('my_' + k, d); }

    function getVoices() {
        var r = VOICES.filter(function (v) { return opt('v_' + v, true); });
        var c = opt('custom_v', '');
        if (c) c.split(',').forEach(function (s) { var t = s.trim(); if (t && r.indexOf(t) === -1) r.push(t); });
        return r;
    }

    function init() {
        Lampa.Storage.set('parser_use', true);
        Lampa.Storage.set('parser_torrent_type', 'jacred');
        Lampa.Storage.set('jacred_url', opt('jacred', 'jacred.xyz'));
        Lampa.Storage.set('torrserver_url', opt('ts', H + '127.0.0.1:8090'));
        Lampa.Storage.set('torrserver_use_link', 'one');
        Lampa.Storage.set('proxy_tmdb', opt('proxy', true));

        var sc = [];
        if (opt('tracks', true)) sc.push(HS + 'nb557.github.io/plugins/tracks.js');
        if (opt('frame', true)) {
            sc.push(HS + 'nb557.github.io/plugins/rating.js');
            if (!$('#my-tor-css').length) $('head').append('<style id="my-tor-css">.torrent-item{border:1px solid rgba(255,255,255,.15);border-radius:.6em;margin-bottom:.6em}.torrent-item.focus{border:2px solid #e50914!important;background:rgba(229,9,20,.15)!important}</style>');
        }
        SOURCES.forEach(function (s) { if (opt('s_' + s.id, s.def)) sc.push(s.url); });
        var cu = opt('custom_u', '');
        if (cu) cu.split(',').forEach(function (u) { if (u.trim()) sc.push(u.trim()); });
        if (sc.length) Lampa.Utils.putScriptAsync(sc);
    }

    function addBtn(e) {
        var r = e.object.activity.render(), m = e.data.movie;
        if (opt('clean', true)) r.find('.view--trailer, .view--reaction, .view--subscribe').remove();
        var tl = Lampa.Timeline.view(Lampa.Utils.hash(m.original_title || m.title));
        var prog = tl && tl.percent > 1 && tl.percent < 95;
        var mode = opt('mode', 'torrent');
        var txt = prog ? 'Продолжить (' + Math.round(tl.percent) + '%)' : (mode === 'online' ? 'Смотреть онлайн' : 'Смотреть торрент');

        r.find('.view--my-play').remove();
        var btn = $('<div class="full-start__button selector view--my-play" style="background:#e50914;color:#fff;font-weight:600;"><span>' + txt + '</span></div>');
        r.find('.full-start__buttons').prepend(btn);

        btn.on('hover:enter', function () {
            if (mode === 'online') {
                var onl = r.find('.view--online, .view--online_mod, .button--online').first();
                onl.length ? onl.trigger('hover:enter') : Lampa.Noty.show('Онлайн загружается...');
            } else {
                window.myTor = true;
                setTimeout(function () { window.myTor = false; }, 15000);
                var tor = r.find('.view--torrent').first();
                tor.length ? tor.trigger('hover:enter') : Lampa.Noty.show('Парсер запускается...');
            }
        });
    }

    function openMenu(items) {
        var favs = getVoices(), list = [], groups = {}, vItems = [];
        items.each(function () {
            var el = $(this), txt = el.text(), low = txt.toLowerCase();
            if (low.indexOf('camrip') !== -1 || low.indexOf('telesync') !== -1 || /\bts\b/.test(low)) return;
            var q = low.indexOf('2160p') !== -1 || low.indexOf('4k') !== -1 ? '4K' : (low.indexOf('1080p') !== -1 ? '1080p' : (low.indexOf('720p') !== -1 ? '720p' : 'Другое'));
            var vm = 'Другая озвучка';
            for (var i = 0; i < favs.length; i++) if (low.indexOf(favs[i].toLowerCase()) !== -1) { vm = favs[i]; break; }
            list.push({ el: el, v: vm, q: q, sub: txt.replace(/\s+/g, ' ').trim().slice(0, 70) });
        });
        if (!list.length) return;
        list.forEach(function (x) { if (!groups[x.v]) groups[x.v] = []; groups[x.v].push(x); });
        favs.concat(['Другая озвучка']).forEach(function (v) { if (groups[v]) vItems.push({ title: v + ' (' + groups[v].length + ')', key: v }); });

        Lampa.Select.show({
            title: 'Выберите озвучку', items: vItems,
            onSelect: function (sv) {
                var ord = { '4K': 1, '1080p': 2, '720p': 3, 'Другое': 4 };
                var qItems = groups[sv.key].sort(function (a, b) { return ord[a.q] - ord[b.q]; }).map(function (x) { return { title: x.q, subtitle: x.sub, target: x.el }; });
                setTimeout(function () {
                    Lampa.Select.show({ title: 'Качество (' + sv.key + ')', items: qItems, onSelect: function (sq) { sq.target.trigger('hover:enter'); }, onBack: function () { Lampa.Controller.toggle('content'); } });
                }, 150);
            },
            onBack: function () { Lampa.Controller.toggle('content'); }
        });
    }

    function settings() {
        Lampa.SettingsApi.addComponent({ component: 'my_menu', name: 'Мой плеер (MY)', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>' });
        Lampa.SettingsApi.addParam({ component: 'my_menu', param: { name: 'my_mode', type: 'select', values: { torrent: 'Торренты (выбор озвучки/качества)', online: 'Онлайн-балансеры' }, default: 'torrent' }, field: { name: 'Режим красной кнопки' } });
        Lampa.SettingsApi.addParam({ component: 'my_menu', param: { name: 'my_reload', type: 'trigger', default: true }, field: { name: 'Кнопка перезагрузки в шапке' } });
        Lampa.SettingsApi.addParam({ component: 'my_menu', param: { name: 'my_tracks', type: 'trigger', default: true }, field: { name: 'Звуковые дорожки (tracks.js)' } });
        Lampa.SettingsApi.addParam({ component: 'my_menu', param: { name: 'my_frame', type: 'trigger', default: true }, field: { name: 'Рамка торрентов и рейтинги' } });
        Lampa.SettingsApi.addParam({ component: 'my_menu', param: { name: 'my_proxy', type: 'trigger', default: true }, field: { name: 'Прокси постеров TMDB' } });
        Lampa.SettingsApi.addParam({ component: 'my_menu', param: { name: 'my_clean', type: 'trigger', default: true }, field: { name: 'Убирать лишние кнопки/меню' } });
        SOURCES.forEach(function (s) { Lampa.SettingsApi.addParam({ component: 'my_menu', param: { name: 'my_s_' + s.id, type: 'trigger', default: s.def }, field: { name: 'Источник: ' + s.name } }); });
        Lampa.SettingsApi.addParam({ component: 'my_menu', param: { name: 'my_custom_u', type: 'input', values: '', default: '' }, field: { name: 'Свои ссылки плагинов (через запятую)' } });
        Lampa.SettingsApi.addParam({ component: 'my_menu', param: { name: 'my_custom_v', type: 'input', values: '', default: '' }, field: { name: 'Добавить озвучки (через запятую)' } });
        VOICES.forEach(function (v) { Lampa.SettingsApi.addParam({ component: 'my_menu', param: { name: 'my_v_' + v, type: 'trigger', default: true }, field: { name: 'Озвучка: ' + v } }); });
        Lampa.SettingsApi.addParam({ component: 'my_menu', param: { name: 'my_ts', type: 'input', values: '', default: H + '127.0.0.1:8090' }, field: { name: 'Адрес TorrServer' } });
        Lampa.SettingsApi.addParam({ component: 'my_menu', param: { name: 'my_jacred', type: 'input', values: '', default: 'jacred.xyz' }, field: { name: 'Домен Jacred' } });
    }

    function run() {
        init(); settings();
        setInterval(function () {
            if (opt('reload', true) && !$('.my-reload-btn').length && $('.head__actions').length) {
                var b = $('<div class="head__action selector my-reload-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg></div>');
                b.on('hover:enter', function () { Lampa.Noty.show('Перезагрузка...'); setTimeout(function () { location.reload(); }, 300); });
                $('.head__actions').prepend(b);
            }
            if (opt('clean', true)) $('.menu__item[data-action="feed"], .menu__item[data-action="relise"], .menu__item[data-action="subscribes"]').remove();
        }, 1500);
        new MutationObserver(function () {
            if (window.myTor && $('.torrent-item').length) { window.myTor = false; setTimeout(function () { openMenu($('.torrent-item')); }, 400); }
        }).observe(document.body, { childList: true, subtree: true });
        Lampa.Listener.follow('full', function (e) { if (e.type === 'complite') addBtn(e); });
    }
    window.appready ? run() : Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') run(); });
})();
