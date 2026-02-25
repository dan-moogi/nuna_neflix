const API_BASE = 'https://api.themoviedb.org/3';
const API_KEY = '1bad3d3715487a8099202f2fb1a6957f';
const IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';

const container = document.getElementById('movies-container');
const loadingEl = document.getElementById('loading');
const errorEl = document.getElementById('error');

function showError(message, is401) {
  if (loadingEl) loadingEl.style.display = 'none';
  if (errorEl) {
    errorEl.innerHTML = message;
    if (is401) {
      errorEl.innerHTML += '<br><br><button type="button" class="retry-btn" id="retry-btn">다시 시도</button>';
      errorEl.innerHTML += '<p class="error-hint">계속 401이면 TMDB 설정에서 API 키가 유효한지 확인해 주세요.</p>';
    } else {
      errorEl.innerHTML += '<br><br><button type="button" class="retry-btn" id="retry-btn">다시 시도</button>';
    }
    errorEl.style.display = 'block';
    var btn = document.getElementById('retry-btn');
    if (btn) btn.addEventListener('click', fetchNowPlaying);
  }
}

function hideLoading() {
  if (loadingEl) loadingEl.style.display = 'none';
}

function buildPosterUrl(path) {
  if (!path) return null;
  return IMAGE_BASE + path;
}

function createMovieCard(movie) {
  const posterUrl = buildPosterUrl(movie.poster_path);
  const card = document.createElement('article');
  card.className = 'movie-card';
  card.setAttribute('data-id', movie.id);

  const posterWrap = document.createElement('div');
  posterWrap.className = 'movie-poster-wrap';

  if (posterUrl) {
    const img = document.createElement('img');
    img.className = 'movie-poster';
    img.src = posterUrl;
    img.alt = movie.title;
    img.loading = 'lazy';
    img.onerror = function () {
      this.style.display = 'none';
      const placeholder = document.createElement('div');
      placeholder.className = 'movie-poster-placeholder';
      placeholder.textContent = movie.title;
      this.parentNode.appendChild(placeholder);
    };
    posterWrap.appendChild(img);
  } else {
    const placeholder = document.createElement('div');
    placeholder.className = 'movie-poster-placeholder';
    placeholder.textContent = movie.title || 'No poster';
    posterWrap.appendChild(placeholder);
  }

  const info = document.createElement('div');
  info.className = 'movie-info';
  const title = document.createElement('h3');
  title.className = 'movie-title';
  title.textContent = movie.title || '제목 없음';
  info.appendChild(title);

  card.appendChild(posterWrap);
  card.appendChild(info);
  return card;
}

function renderMovies(movies) {
  hideLoading();
  if (errorEl) errorEl.style.display = 'none';

  if (!movies || !movies.length) {
    showError('표시할 영화가 없습니다.');
    return;
  }

  container.innerHTML = '';
  movies.forEach(function (movie) {
    container.appendChild(createMovieCard(movie));
  });
}

function requestNowPlaying(useBearer) {
  var url = API_BASE + '/movie/now_playing?language=ko-KR&page=1';
  if (!useBearer) url += '&api_key=' + encodeURIComponent(API_KEY);

  var opts = { method: 'GET', headers: { 'Accept': 'application/json' } };
  if (useBearer) opts.headers['Authorization'] = 'Bearer ' + API_KEY;

  return fetch(url, opts);
}

function fetchNowPlaying() {
  // TMDB: v3는 api_key 쿼리, v4는 Bearer 토큰. Bearer 먼저 시도 후 401이면 쿼리로 재시도
  requestNowPlaying(true)
    .then(function (res) {
      if (res.ok) return res.json();
      if (res.status === 401) return requestNowPlaying(false).then(function (r) {
        if (!r.ok) throw new Error('API 요청 실패: ' + r.status);
        return r.json();
      });
      throw new Error('API 요청 실패: ' + res.status);
    })
    .then(function (data) {
      var list = data && data.results ? data.results : [];
      renderMovies(list);
    })
    .catch(function (err) {
      console.error(err);
      var is401 = (err.message || '').indexOf('401') !== -1;
      showError('영화 목록을 불러오지 못했습니다. ' + (err.message || ''), is401);
    });
}

document.addEventListener('DOMContentLoaded', fetchNowPlaying);
