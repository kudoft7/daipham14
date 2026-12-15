/**
 * 裝甲典藏館 — Pure Vanilla JavaScript Single Page Application Controller
 * 支援 Hash 路由、多維度篩選排序、圖錄/檔案清單切換、典藏詳情檢視、放大燈箱、
 * 跨國機體規格比對室，以及 localStorage 個人典藏夾與 CSV 匯出。
 */
(function () {
  'use strict';

  var DATA = window.ARMOR_ARCHIVE_DATA;
  if (!DATA) return;

  var STORAGE_SAVED_KEY = 'armor_archive_saved_ids_v1';
  var STORAGE_COMPARE_KEY = 'armor_archive_compare_ids_v1';

  var state = {
    route: 'archive',
    displayMode: 'grid',
    search: '',
    silhouette: 'all',
    material: 'all',
    region: 'all',
    sort: 'accession',
    savedIds: loadStoredArray(STORAGE_SAVED_KEY, []),
    compareIds: loadStoredArray(STORAGE_COMPARE_KEY, ['m1a2-abrams', 'leopard-2a7']),
    activeTankId: null
  };

  /* --------------------------------------------------------------------------
     Utilities & Safe Escaping
     -------------------------------------------------------------------------- */
  function loadStoredArray(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback.slice();
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return fallback.slice();
      return parsed.filter(function (id) {
        return DATA.tanks.some(function (t) {
          return t.id === id;
        });
      });
    } catch (e) {
      return fallback.slice();
    }
  }

  function saveStoredArray(key, arr) {
    try {
      window.localStorage.setItem(key, JSON.stringify(arr));
    } catch (e) {
      // Ignore storage quota / private mode failures gracefully
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getTankById(id) {
    for (var i = 0; i < DATA.tanks.length; i++) {
      if (DATA.tanks[i].id === id) return DATA.tanks[i];
    }
    return null;
  }

  function getSilhouetteById(id) {
    for (var i = 0; i < DATA.silhouettes.length; i++) {
      if (DATA.silhouettes[i].id === id) return DATA.silhouettes[i];
    }
    return null;
  }

  function getMaterialById(id) {
    for (var i = 0; i < DATA.materials.length; i++) {
      if (DATA.materials[i].id === id) return DATA.materials[i];
    }
    return null;
  }

  function showToast(message) {
    var region = document.getElementById('toast-region');
    if (!region) return;
    var toast = document.createElement('div');
    toast.className = 'toast-msg';
    toast.textContent = message;
    region.appendChild(toast);

    window.requestAnimationFrame(function () {
      toast.classList.add('is-visible');
    });

    window.setTimeout(function () {
      toast.classList.remove('is-visible');
      window.setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 220);
    }, 2400);
  }

  function buildImageFallbackHtml(code, title) {
    return (
      '<div class="img-fallback">' +
      '<span class="img-fallback-code">' + escapeHtml(code) + '</span>' +
      '<span class="img-fallback-title">' + escapeHtml(title) + '</span>' +
      '</div>'
    );
  }

  function attachImageFallbackHandlers(container) {
    var imgs = container.querySelectorAll('img[data-fallback-title]');
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        img.addEventListener('error', function () {
          var parent = img.parentElement;
          if (!parent) return;
          var code = img.getAttribute('data-fallback-code') || 'ARCHIVE';
          var title = img.getAttribute('data-fallback-title') || '';
          parent.innerHTML = buildImageFallbackHtml(code, title);
        });
      })(imgs[i]);
    }
  }

  function bookmarkSvg(isSaved) {
    return (
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="' +
      (isSaved ? 'currentColor' : 'none') +
      '" stroke="currentColor" stroke-width="1.7" aria-hidden="true">' +
      '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>' +
      '</svg>'
    );
  }

  /* --------------------------------------------------------------------------
     Filtering & Sorting Logic
     -------------------------------------------------------------------------- */
  function getFilteredTanks() {
    var keyword = state.search.trim().toLowerCase();

    var filtered = DATA.tanks.filter(function (tank) {
      if (state.silhouette !== 'all' && tank.silhouetteId !== state.silhouette) {
        return false;
      }
      if (state.material !== 'all' && tank.materialId !== state.material) {
        return false;
      }
      if (state.region !== 'all' && tank.region !== state.region) {
        return false;
      }
      if (keyword) {
        var sil = getSilhouetteById(tank.silhouetteId);
        var mat = getMaterialById(tank.materialId);
        var haystack = [
          tank.accession,
          tank.name,
          tank.enName,
          tank.country,
          tank.region,
          tank.atelier,
          tank.generation,
          tank.mainGun,
          sil ? sil.name + ' ' + sil.enName : '',
          mat ? mat.name + ' ' + mat.enName : ''
        ]
          .join(' ')
          .toLowerCase();
        if (haystack.indexOf(keyword) === -1) return false;
      }
      return true;
    });

    filtered.sort(function (a, b) {
      switch (state.sort) {
        case 'weight-desc':
          return b.weightTons - a.weightTons;
        case 'weight-asc':
          return a.weightTons - b.weightTons;
        case 'power-desc':
          return b.powerHp - a.powerHp;
        case 'ratio-desc':
          return b.powerToWeight - a.powerToWeight;
        case 'year-desc':
          return b.serviceYear - a.serviceYear;
        case 'accession':
        default:
          return a.accession.localeCompare(b.accession);
      }
    });

    return filtered;
  }

  function hasActiveFilters() {
    return (
      state.search.trim() !== '' ||
      state.silhouette !== 'all' ||
      state.material !== 'all' ||
      state.region !== 'all'
    );
  }

  /* --------------------------------------------------------------------------
     Render: Archive Catalog (Grid & Table)
     -------------------------------------------------------------------------- */
  function renderCatalog() {
    var tanks = getFilteredTanks();
    var gridEl = document.getElementById('catalog-grid');
    var tableWrapEl = document.getElementById('catalog-table-wrap');
    var tableBodyEl = document.getElementById('catalog-table-body');
    var emptyEl = document.getElementById('catalog-empty');
    var summaryEl = document.getElementById('results-summary');
    var resetBtn = document.getElementById('reset-filters-btn');

    if (summaryEl) {
      if (hasActiveFilters()) {
        summaryEl.textContent = '篩選結果：共找到 ' + tanks.length + ' 款機體（總典藏 ' + DATA.tanks.length + ' 款）';
      } else {
        summaryEl.textContent = '顯示全部 ' + tanks.length + ' 款國際主力戰車典藏機體';
      }
    }

    if (resetBtn) {
      resetBtn.hidden = !hasActiveFilters();
    }

    if (tanks.length === 0) {
      gridEl.hidden = true;
      tableWrapEl.hidden = true;
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;

    if (state.displayMode === 'grid') {
      gridEl.hidden = false;
      tableWrapEl.hidden = true;
      gridEl.innerHTML = tanks
        .map(function (tank) {
          var sil = getSilhouetteById(tank.silhouetteId);
          var mat = getMaterialById(tank.materialId);
          var isSaved = state.savedIds.indexOf(tank.id) !== -1;
          var isCompared = state.compareIds.indexOf(tank.id) !== -1;

          return (
            '<article class="tank-plate">' +
            '<div class="plate-media" data-open-tank="' + escapeHtml(tank.id) + '" role="button" tabindex="0" aria-label="檢視 ' + escapeHtml(tank.name) + ' 完整機體檔案">' +
            '<img src="' + escapeHtml(tank.image) + '" alt="' + escapeHtml(tank.name + '（' + tank.country + '現役主力戰車）') + '" referrerpolicy="no-referrer" loading="lazy" data-fallback-code="' + escapeHtml(tank.accession) + '" data-fallback-title="' + escapeHtml(tank.name) + '" />' +
            '</div>' +
            '<div class="plate-body">' +
            '<p class="plate-meta-line">' +
            '<span class="plate-meta-code">' + escapeHtml(tank.accession) + '</span>' +
            '<span aria-hidden="true">·</span>' +
            '<span>' + escapeHtml(tank.country) + '</span>' +
            '<span aria-hidden="true">·</span>' +
            '<span>' + escapeHtml(tank.generation) + '</span>' +
            '</p>' +
            '<h3 class="plate-title">' +
            '<button type="button" class="plate-title-btn" data-open-tank="' + escapeHtml(tank.id) + '">' + escapeHtml(tank.name) + '</button>' +
            '</h3>' +
            '<p class="plate-subtitle">' + escapeHtml(tank.enName) + '</p>' +
            '<div class="plate-taxonomy">' +
            '<div class="plate-taxonomy-row"><span class="taxonomy-key">造型輪廓</span><span class="taxonomy-val">' + escapeHtml(sil ? sil.name : '') + '</span></div>' +
            '<div class="plate-taxonomy-row"><span class="taxonomy-key">裝甲材質</span><span class="taxonomy-val">' + escapeHtml(mat ? mat.name : '') + '</span></div>' +
            '</div>' +
            '<div class="plate-specs-strip">' +
            '<div class="spec-cell"><span class="spec-cell-label">戰鬥全重</span><span class="spec-cell-val tabular">' + tank.weightTons.toFixed(1) + ' t</span></div>' +
            '<div class="spec-cell"><span class="spec-cell-label">引擎馬力</span><span class="spec-cell-val tabular">' + tank.powerHp.toLocaleString('en-US') + ' hp</span></div>' +
            '<div class="spec-cell"><span class="spec-cell-label">功重比</span><span class="spec-cell-val tabular">' + tank.powerToWeight.toFixed(1) + ' hp/t</span></div>' +
            '</div>' +
            '<div class="plate-actions">' +
            '<button type="button" class="btn-outline" data-open-tank="' + escapeHtml(tank.id) + '">檢視檔案</button>' +
            '<button type="button" class="btn-outline' + (isCompared ? ' is-selected' : '') + '" data-toggle-compare="' + escapeHtml(tank.id) + '">' + (isCompared ? '已列比對' : '加入比對') + '</button>' +
            '<button type="button" class="icon-bookmark-btn' + (isSaved ? ' is-saved' : '') + '" data-toggle-save="' + escapeHtml(tank.id) + '" aria-label="' + (isSaved ? '從典藏夾移除 ' : '收藏至典藏夾 ') + escapeHtml(tank.name) + '" aria-pressed="' + (isSaved ? 'true' : 'false') + '">' +
            bookmarkSvg(isSaved) +
            '</button>' +
            '</div>' +
            '</div>' +
            '</article>'
          );
        })
        .join('');
      attachImageFallbackHandlers(gridEl);
    } else {
      gridEl.hidden = true;
      tableWrapEl.hidden = false;
      tableBodyEl.innerHTML = tanks
        .map(function (tank) {
          var sil = getSilhouetteById(tank.silhouetteId);
          var mat = getMaterialById(tank.materialId);
          var isCompared = state.compareIds.indexOf(tank.id) !== -1;

          return (
            '<tr>' +
            '<td class="tabular">' + escapeHtml(tank.accession) + '</td>' +
            '<td><button type="button" class="table-tank-name" data-open-tank="' + escapeHtml(tank.id) + '">' + escapeHtml(tank.name) + '<span class="table-tank-en">' + escapeHtml(tank.enName) + '</span></button></td>' +
            '<td>' + escapeHtml(tank.country) + ' · ' + escapeHtml(tank.generation) + '</td>' +
            '<td>' + escapeHtml(sil ? sil.name : '') + '</td>' +
            '<td>' + escapeHtml(mat ? mat.name : '') + '</td>' +
            '<td class="num-col">' + tank.weightTons.toFixed(1) + '</td>' +
            '<td class="num-col">' + tank.powerHp.toLocaleString('en-US') + '</td>' +
            '<td class="num-col">' + tank.powerToWeight.toFixed(1) + '</td>' +
            '<td class="action-col">' +
            '<button type="button" class="btn-subtle" data-open-tank="' + escapeHtml(tank.id) + '">檢視</button> ' +
            '<button type="button" class="btn-outline' + (isCompared ? ' is-selected' : '') + '" data-toggle-compare="' + escapeHtml(tank.id) + '">' + (isCompared ? '已比對' : '比對') + '</button>' +
            '</td>' +
            '</tr>'
          );
        })
        .join('');
    }
  }

  /* --------------------------------------------------------------------------
     Render: Silhouettes View
     -------------------------------------------------------------------------- */
  function renderSilhouettes() {
    var listEl = document.getElementById('silhouettes-list');
    if (!listEl) return;

    listEl.innerHTML = DATA.silhouettes
      .map(function (sil) {
        var matchingTanks = DATA.tanks.filter(function (t) {
          return t.silhouetteId === sil.id;
        });

        var tankButtonsHtml = matchingTanks
          .map(function (t) {
            return (
              '<button type="button" class="related-tank-btn" data-open-tank="' + escapeHtml(t.id) + '">' +
              '<img src="' + escapeHtml(t.image) + '" alt="' + escapeHtml(t.name) + '" referrerpolicy="no-referrer" loading="lazy" />' +
              '<span>' + escapeHtml(t.name) + '（' + escapeHtml(t.country) + '）</span>' +
              '</button>'
            );
          })
          .join('');

        return (
          '<article class="silhouette-entry">' +
          '<div class="silhouette-blueprint">' +
          '<div class="blueprint-header">' +
          '<span class="tabular">' + escapeHtml(sil.code) + '</span>' +
          '<span>側視立面比例線稿 · 收錄 ' + matchingTanks.length + ' 款</span>' +
          '</div>' +
          '<div class="blueprint-svg-wrap">' + sil.svgBlueprint + '</div>' +
          '<div class="blueprint-metrics">' +
          '<span>' + escapeHtml(sil.proportion) + '</span>' +
          '</div>' +
          '</div>' +
          '<div class="silhouette-content">' +
          '<p class="editorial-kicker"><span>' + escapeHtml(sil.code) + '</span><span aria-hidden="true">·</span><span>' + escapeHtml(sil.enName) + '</span></p>' +
          '<h2 class="silhouette-name">' + escapeHtml(sil.name) + '</h2>' +
          '<p class="silhouette-desc">' + escapeHtml(sil.aestheticNote) + '</p>' +
          '<dl class="silhouette-traits">' +
          '<div class="trait-item"><dt>砲塔剪裁</dt><dd>' + escapeHtml(sil.tailoringFeatures.turretCut) + '</dd></div>' +
          '<div class="trait-item"><dt>車體輪廓</dt><dd>' + escapeHtml(sil.tailoringFeatures.hullProfile) + '</dd></div>' +
          '<div class="trait-item"><dt>視覺語彙</dt><dd>' + escapeHtml(sil.tailoringFeatures.visualSignature) + '</dd></div>' +
          '<div class="trait-item"><dt>彈道特徵</dt><dd>' + escapeHtml(sil.ballisticTrait) + '</dd></div>' +
          '</dl>' +
          '<div class="related-tanks-row">' +
          tankButtonsHtml +
          '<button type="button" class="btn-subtle" data-filter-by-silhouette="' + escapeHtml(sil.id) + '">在目錄中篩選此輪廓</button>' +
          '</div>' +
          '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  /* --------------------------------------------------------------------------
     Render: Material Swatches View
     -------------------------------------------------------------------------- */
  function renderMaterials() {
    var gridEl = document.getElementById('materials-grid');
    if (!gridEl) return;

    gridEl.innerHTML = DATA.materials
      .map(function (mat) {
        var matchingTanks = DATA.tanks.filter(function (t) {
          return t.materialId === mat.id;
        });

        var visualHtml = mat.image
          ? '<img src="' + escapeHtml(mat.image) + '" alt="' + escapeHtml(mat.name + '微距材質樣本') + '" referrerpolicy="no-referrer" loading="lazy" data-fallback-code="' + escapeHtml(mat.code) + '" data-fallback-title="' + escapeHtml(mat.name) + '" />'
          : '<div class="swatch-svg-plate">' + mat.svgSwatch + '</div>';

        var tankLinksHtml = matchingTanks
          .map(function (t) {
            return (
              '<button type="button" class="inline-tank-link" data-open-tank="' + escapeHtml(t.id) + '">' +
              escapeHtml(t.name) +
              '</button>'
            );
          })
          .join('');

        return (
          '<article class="material-swatch-card">' +
          '<div class="swatch-visual">' + visualHtml + '</div>' +
          '<div class="swatch-body">' +
          '<p class="editorial-kicker"><span class="tabular">' + escapeHtml(mat.code) + '</span><span aria-hidden="true">·</span><span>' + escapeHtml(mat.origin) + '</span></p>' +
          '<h2 class="swatch-title">' + escapeHtml(mat.name) + '</h2>' +
          '<p class="swatch-en">' + escapeHtml(mat.enName) + '</p>' +
          '<p class="swatch-desc">' + escapeHtml(mat.description) + '</p>' +
          '<dl class="swatch-spec-list">' +
          '<div class="swatch-spec-row"><dt>分層構成</dt><dd>' + escapeHtml(mat.composition) + '</dd></div>' +
          '<div class="swatch-spec-row"><dt>表面處理</dt><dd>' + escapeHtml(mat.surfaceFinish) + '</dd></div>' +
          '<div class="swatch-spec-row"><dt>質量效率</dt><dd>' + escapeHtml(mat.weightEfficiency) + '</dd></div>' +
          '</dl>' +
          '<div class="swatch-bars">' +
          '<div class="bar-row">' +
          '<div class="bar-label-row"><span>抗動能穿甲彈表現（APFSDS 相對指標）</span><span class="tabular">' + mat.kineticRating + ' / 100</span></div>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + mat.kineticRating + '%"></div></div>' +
          '</div>' +
          '<div class="bar-row">' +
          '<div class="bar-label-row"><span>抗化學能破甲彈表現（HEAT 相對指標）</span><span class="tabular">' + mat.chemicalRating + ' / 100</span></div>' +
          '<div class="bar-track"><div class="bar-fill is-secondary" style="width:' + mat.chemicalRating + '%"></div></div>' +
          '</div>' +
          '</div>' +
          '<div class="swatch-footer">' +
          '<div class="swatch-tank-links">' + tankLinksHtml + '</div>' +
          '<button type="button" class="btn-subtle" data-filter-by-material="' + escapeHtml(mat.id) + '">篩選採用機體</button>' +
          '</div>' +
          '</div>' +
          '</article>'
        );
      })
      .join('');

    attachImageFallbackHandlers(gridEl);
  }

  /* --------------------------------------------------------------------------
     Render: Comparison Studio
     -------------------------------------------------------------------------- */
  function renderCompare() {
    var selectorBar = document.getElementById('compare-selector-bar');
    var stageEl = document.getElementById('compare-stage');
    if (!selectorBar || !stageEl) return;

    var slots = [0, 1, 2];
    selectorBar.innerHTML = slots
      .map(function (idx) {
        var selectedId = state.compareIds[idx] || '';
        var optionsHtml =
          '<option value="">— 選擇機體加入比對 —</option>' +
          DATA.tanks
            .map(function (t) {
              var isSelected = t.id === selectedId ? ' selected' : '';
              return (
                '<option value="' + escapeHtml(t.id) + '"' + isSelected + '>' +
                escapeHtml(t.accession + ' · ' + t.name + '（' + t.country + '）') +
                '</option>'
              );
            })
            .join('');

        return (
          '<div class="compare-slot-picker">' +
          '<div class="compare-slot-header">' +
          '<span>對照欄位 0' + (idx + 1) + '</span>' +
          (selectedId
            ? '<button type="button" class="compare-clear-slot" data-clear-compare-slot="' + idx + '">移除</button>'
            : '<span>空位</span>') +
          '</div>' +
          '<select class="filter-select" data-compare-slot="' + idx + '" aria-label="選擇比對欄位 ' + (idx + 1) + ' 的機體">' +
          optionsHtml +
          '</select>' +
          '</div>'
        );
      })
      .join('');

    var activeTanks = state.compareIds
      .map(getTankById)
      .filter(function (t) {
        return Boolean(t);
      });

    if (activeTanks.length === 0) {
      stageEl.innerHTML =
        '<div class="empty-state">' +
        '<h3 class="empty-title">比對室目前沒有機體</h3>' +
        '<p class="empty-desc">請於上方下拉選單挑選最多三款主力戰車，即可進行跨國結構與規格比對。</p>' +
        '</div>';
      return;
    }

    var maxWeight = 70;
    var maxPower = 1600;
    var maxRatio = 30;
    var maxSpeed = 80;

    function buildMetricCell(valueText, ratioPercent) {
      var clamped = Math.max(8, Math.min(100, Math.round(ratioPercent)));
      return (
        '<td>' +
        '<div class="tabular">' + escapeHtml(valueText) + '</div>' +
        '<div class="compare-metric-bar"><div class="compare-metric-fill" style="width:' + clamped + '%"></div></div>' +
        '</td>'
      );
    }

    var headerRow =
      '<tr><th scope="row" class="compare-row-label">機體圖版</th>' +
      activeTanks
        .map(function (t) {
          return (
            '<td class="compare-photo-cell">' +
            '<div class="compare-thumb" data-open-tank="' + escapeHtml(t.id) + '" role="button" tabindex="0">' +
            '<img src="' + escapeHtml(t.image) + '" alt="' + escapeHtml(t.name) + '" referrerpolicy="no-referrer" data-fallback-code="' + escapeHtml(t.accession) + '" data-fallback-title="' + escapeHtml(t.name) + '" />' +
            '</div>' +
            '<h3 class="compare-tank-heading">' + escapeHtml(t.name) + '</h3>' +
            '<p class="compare-tank-meta">' + escapeHtml(t.accession + ' · ' + t.country + ' · ' + t.generation) + '</p>' +
            '</td>'
          );
        })
        .join('') +
      '</tr>';

    var rows = [
      {
        label: '軍工坊 / 製造商',
        cells: activeTanks.map(function (t) {
          return '<td>' + escapeHtml(t.atelier) + '</td>';
        })
      },
      {
        label: '造型輪廓分類',
        cells: activeTanks.map(function (t) {
          var sil = getSilhouetteById(t.silhouetteId);
          return '<td>' + escapeHtml(sil ? sil.name : '') + '</td>';
        })
      },
      {
        label: '主要裝甲材質',
        cells: activeTanks.map(function (t) {
          var mat = getMaterialById(t.materialId);
          return '<td>' + escapeHtml(mat ? mat.name : '') + '</td>';
        })
      },
      {
        label: '戰鬥全重',
        cells: activeTanks.map(function (t) {
          return buildMetricCell(t.weightTons.toFixed(1) + ' 公噸', (t.weightTons / maxWeight) * 100);
        })
      },
      {
        label: '引擎輸出馬力',
        cells: activeTanks.map(function (t) {
          return buildMetricCell(t.powerHp.toLocaleString('en-US') + ' hp', (t.powerHp / maxPower) * 100);
        })
      },
      {
        label: '功重比',
        cells: activeTanks.map(function (t) {
          return buildMetricCell(t.powerToWeight.toFixed(1) + ' hp/t', (t.powerToWeight / maxRatio) * 100);
        })
      },
      {
        label: '最高公路時速',
        cells: activeTanks.map(function (t) {
          return buildMetricCell(t.maxSpeedKmh + ' km/h', (t.maxSpeedKmh / maxSpeed) * 100);
        })
      },
      {
        label: '作戰行程',
        cells: activeTanks.map(function (t) {
          return '<td class="tabular">' + t.rangeKm + ' km</td>';
        })
      },
      {
        label: '主要武裝',
        cells: activeTanks.map(function (t) {
          return '<td>' + escapeHtml(t.mainGun) + '</td>';
        })
      },
      {
        label: '乘員與裝填',
        cells: activeTanks.map(function (t) {
          return '<td>' + t.crew + ' 人 · ' + escapeHtml(t.loaderType) + '</td>';
        })
      },
      {
        label: '主動防禦系統',
        cells: activeTanks.map(function (t) {
          return '<td>' + escapeHtml(t.aps) + '</td>';
        })
      },
      {
        label: '車身尺寸',
        cells: activeTanks.map(function (t) {
          return '<td class="tabular">' + escapeHtml(t.dimensions) + '</td>';
        })
      }
    ];

    var bodyHtml = rows
      .map(function (r) {
        return '<tr><th scope="row" class="compare-row-label">' + escapeHtml(r.label) + '</th>' + r.cells.join('') + '</tr>';
      })
      .join('');

    stageEl.innerHTML = '<table class="compare-table"><tbody>' + headerRow + bodyHtml + '</tbody></table>';
    attachImageFallbackHandlers(stageEl);
  }

  /* --------------------------------------------------------------------------
     Render: Accession Detail Dossier Modal
     -------------------------------------------------------------------------- */
  function openTankDossier(tankId, updateHash) {
    var tank = getTankById(tankId);
    if (!tank) return;

    state.activeTankId = tankId;
    var modal = document.getElementById('dossier-modal');
    var contentEl = document.getElementById('dossier-content');
    var counterEl = document.getElementById('dossier-counter');
    var sil = getSilhouetteById(tank.silhouetteId);
    var mat = getMaterialById(tank.materialId);
    var idx = DATA.tanks.indexOf(tank);
    var isSaved = state.savedIds.indexOf(tank.id) !== -1;
    var isCompared = state.compareIds.indexOf(tank.id) !== -1;

    if (counterEl) {
      var numStr = idx + 1 < 10 ? '0' + (idx + 1) : String(idx + 1);
      counterEl.textContent = numStr + ' / ' + DATA.tanks.length;
    }

    var swatchThumbHtml = mat && mat.image
      ? '<img src="' + escapeHtml(mat.image) + '" alt="' + escapeHtml(mat.name) + '" referrerpolicy="no-referrer" />'
      : '<div class="img-fallback"><span class="img-fallback-code">' + escapeHtml(mat ? mat.code : 'MAT') + '</span></div>';

    contentEl.innerHTML =
      '<div class="dossier-layout">' +
      '<div class="dossier-media-col">' +
      '<div class="dossier-main-plate" id="dossier-zoom-trigger" role="button" tabindex="0" aria-label="點擊放大檢視原圖">' +
      '<img src="' + escapeHtml(tank.image) + '" alt="' + escapeHtml(tank.name) + '" referrerpolicy="no-referrer" data-fallback-code="' + escapeHtml(tank.accession) + '" data-fallback-title="' + escapeHtml(tank.name) + '" />' +
      '</div>' +
      '<div class="dossier-photo-bar">' +
      '<span>圖版來源：' + escapeHtml(tank.photoCredit) + '</span>' +
      '<button type="button" class="btn-subtle" id="dossier-lightbox-btn">放大原圖</button>' +
      '</div>' +
      '<div class="dossier-swatch-preview">' +
      '<div class="dossier-swatch-thumb">' + swatchThumbHtml + '</div>' +
      '<div class="dossier-swatch-info">' +
      '<p class="swatch-mini-title">' + escapeHtml(mat ? mat.name : '') + '</p>' +
      '<p>' + escapeHtml(mat ? mat.composition : '') + '</p>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="dossier-info-col">' +
      '<p class="editorial-kicker"><span class="tabular">' + escapeHtml(tank.accession) + '</span><span aria-hidden="true">·</span><span>' + escapeHtml(tank.country) + '</span><span aria-hidden="true">·</span><span>' + escapeHtml(tank.generation) + '</span><span aria-hidden="true">·</span><span class="tabular">' + tank.serviceYear + ' 年服役</span></p>' +
      '<h2 id="dossier-title" class="dossier-title">' + escapeHtml(tank.name) + '</h2>' +
      '<p class="dossier-en-name">' + escapeHtml(tank.enName) + '</p>' +
      '<div class="dossier-action-row">' +
      '<button type="button" class="btn-primary" data-deploy-battle="' + escapeHtml(tank.id) + '">駕駛此車出擊</button>' +
      '<button type="button" class="btn-outline" id="dossier-engine-btn">啟動引擎試聽</button>' +
      '<button type="button" class="btn-outline" data-toggle-compare="' + escapeHtml(tank.id) + '">' + (isCompared ? '移出規格比對' : '加入規格比對') + '</button>' +
      '<button type="button" class="btn-outline' + (isSaved ? ' is-selected' : '') + '" data-toggle-save="' + escapeHtml(tank.id) + '">' + (isSaved ? '已收藏於典藏夾' : '收藏至典藏夾') + '</button>' +
      '</div>' +
      '<dl class="accession-dl">' +
      '<div class="accession-row"><dt>軍工坊</dt><dd>' + escapeHtml(tank.atelier) + '</dd></div>' +
      '<div class="accession-row"><dt>造型輪廓</dt><dd>' + escapeHtml(sil ? sil.name : '') + '</dd></div>' +
      '<div class="accession-row"><dt>裝甲系統</dt><dd>' + escapeHtml(mat ? mat.name : '') + '</dd></div>' +
      '<div class="accession-row"><dt>主要武裝</dt><dd>' + escapeHtml(tank.mainGun) + '</dd></div>' +
      '<div class="accession-row"><dt>戰鬥全重</dt><dd class="tabular">' + tank.weightTons.toFixed(1) + ' 公噸</dd></div>' +
      '<div class="accession-row"><dt>動力系統</dt><dd>' + escapeHtml(tank.engine) + '（<span class="tabular">' + tank.powerHp.toLocaleString('en-US') + ' hp · ' + tank.powerToWeight.toFixed(1) + ' hp/t</span>）</dd></div>' +
      '<div class="accession-row"><dt>機動行程</dt><dd class="tabular">極速 ' + tank.maxSpeedKmh + ' km/h · 行程 ' + tank.rangeKm + ' km</dd></div>' +
      '<div class="accession-row"><dt>乘員與裝填</dt><dd>' + tank.crew + ' 人 · ' + escapeHtml(tank.loaderType) + '</dd></div>' +
      '<div class="accession-row"><dt>主動防禦</dt><dd>' + escapeHtml(tank.aps) + '</dd></div>' +
      '<div class="accession-row"><dt>機體尺寸</dt><dd class="tabular">' + escapeHtml(tank.dimensions) + '</dd></div>' +
      '</dl>' +
      '</div>' +
      '</div>' +
      '<div class="dossier-essays">' +
      '<section class="essay-block">' +
      '<h3>造型美學與結構評析</h3>' +
      '<p class="has-dropcap">' + escapeHtml(tank.silhouetteNotes) + '</p>' +
      '</section>' +
      '<section class="essay-block">' +
      '<h3>裝甲分層與材質構成</h3>' +
      '<p class="has-dropcap">' + escapeHtml(tank.materialNotes) + '</p>' +
      '</section>' +
      '</div>';

    attachImageFallbackHandlers(contentEl);
    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    var zoomTrigger = document.getElementById('dossier-zoom-trigger');
    var zoomBtn = document.getElementById('dossier-lightbox-btn');
    var engineBtn = document.getElementById('dossier-engine-btn');
    if (zoomTrigger) {
      zoomTrigger.addEventListener('click', function () {
        openLightbox(tank);
      });
    }
    if (zoomBtn) {
      zoomBtn.addEventListener('click', function () {
        openLightbox(tank);
      });
    }
    if (engineBtn) {
      engineBtn.addEventListener('click', function () {
        if (!window.TankAudioEngine) return;
        engineBtn.disabled = true;
        engineBtn.textContent = '引擎運轉試聽中...';
        showToast('啟動 ' + tank.name + ' — ' + window.TankAudioEngine.getEngineLabel(tank));
        window.TankAudioEngine.playEngineRevPreview(tank, function () {
          engineBtn.disabled = false;
          engineBtn.textContent = '啟動引擎試聽';
        });
      });
    }

    if (updateHash !== false) {
      var targetHash = '#/tank/' + tank.id;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, '', targetHash);
      }
    }
  }

  function closeTankDossier() {
    var modal = document.getElementById('dossier-modal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    state.activeTankId = null;
    document.body.style.overflow = '';
    if (window.TankAudioEngine) {
      window.TankAudioEngine.stopEngine();
    }
    if (window.location.hash.indexOf('#/tank/') === 0) {
      window.history.replaceState(null, '', '#/' + state.route);
    }
  }

  function stepTankDossier(delta) {
    if (!state.activeTankId) return;
    if (window.TankAudioEngine) {
      window.TankAudioEngine.stopEngine();
    }
    var currentIdx = -1;
    for (var i = 0; i < DATA.tanks.length; i++) {
      if (DATA.tanks[i].id === state.activeTankId) {
        currentIdx = i;
        break;
      }
    }
    if (currentIdx === -1) return;
    var nextIdx = (currentIdx + delta + DATA.tanks.length) % DATA.tanks.length;
    openTankDossier(DATA.tanks[nextIdx].id, true);
  }

  /* --------------------------------------------------------------------------
     Lightbox
     -------------------------------------------------------------------------- */
  function openLightbox(tank) {
    var lb = document.getElementById('lightbox-modal');
    var img = document.getElementById('lightbox-img');
    var cap = document.getElementById('lightbox-caption');
    if (!lb || !img || !cap) return;
    img.src = tank.image;
    img.alt = tank.name;
    cap.textContent = tank.accession + ' — ' + tank.name + '（' + tank.enName + '）｜' + tank.photoCredit;
    lb.hidden = false;
  }

  function closeLightbox() {
    var lb = document.getElementById('lightbox-modal');
    if (lb) lb.hidden = true;
  }

  /* --------------------------------------------------------------------------
     Saved Collection Drawer & CSV Export
     -------------------------------------------------------------------------- */
  function renderCollectionDrawer() {
    var countEl = document.getElementById('collection-count');
    var inlineCompareEl = document.getElementById('compare-count-inline');
    var listEl = document.getElementById('collection-list');

    if (countEl) countEl.textContent = String(state.savedIds.length);
    if (inlineCompareEl) inlineCompareEl.textContent = String(state.compareIds.length);
    if (!listEl) return;

    if (state.savedIds.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state">' +
        '<h3 class="empty-title">典藏夾尚無收藏機體</h3>' +
        '<p class="empty-desc">點擊任一主力戰車卡片上的書籤圖示，即可收藏並匯出您的專屬研究清單。</p>' +
        '</div>';
      return;
    }

    listEl.innerHTML = state.savedIds
      .map(function (id) {
        var tank = getTankById(id);
        if (!tank) return '';
        return (
          '<div class="saved-item">' +
          '<img src="' + escapeHtml(tank.image) + '" alt="' + escapeHtml(tank.name) + '" referrerpolicy="no-referrer" />' +
          '<div class="saved-item-info">' +
          '<h3 class="saved-item-title"><button type="button" class="plate-title-btn" data-open-tank="' + escapeHtml(tank.id) + '">' + escapeHtml(tank.name) + '</button></h3>' +
          '<p class="saved-item-meta">' + escapeHtml(tank.accession + ' · ' + tank.country + ' · ' + tank.weightTons.toFixed(1) + ' t') + '</p>' +
          '</div>' +
          '<button type="button" class="btn-subtle" data-toggle-save="' + escapeHtml(tank.id) + '">移除</button>' +
          '</div>'
        );
      })
      .join('');
  }

  function openCollectionDrawer() {
    var drawer = document.getElementById('collection-drawer');
    var trigger = document.getElementById('open-collection-btn');
    if (!drawer) return;
    renderCollectionDrawer();
    drawer.hidden = false;
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
  }

  function closeCollectionDrawer() {
    var drawer = document.getElementById('collection-drawer');
    var trigger = document.getElementById('open-collection-btn');
    if (!drawer) return;
    drawer.hidden = true;
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  }

  function exportCollectionCsv() {
    var targetTanks = state.savedIds.length > 0
      ? state.savedIds.map(getTankById).filter(Boolean)
      : DATA.tanks;

    var headers = ['典藏編號', '機體名稱', '英文代號', '原產國', '世代', '造型輪廓', '裝甲材質', '戰鬥全重(t)', '引擎馬力(hp)', '功重比(hp/t)', '主砲'];
    var lines = [headers.join(',')];

    targetTanks.forEach(function (t) {
      var sil = getSilhouetteById(t.silhouetteId);
      var mat = getMaterialById(t.materialId);
      var row = [
        t.accession,
        t.name,
        t.enName,
        t.country,
        t.generation,
        sil ? sil.name : '',
        mat ? mat.name : '',
        t.weightTons,
        t.powerHp,
        t.powerToWeight,
        t.mainGun
      ].map(function (cell) {
        return '"' + String(cell).replace(/"/g, '""') + '"';
      });
      lines.push(row.join(','));
    });

    var blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var url = window.URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = state.savedIds.length > 0 ? '裝甲典藏館_個人典藏清單.csv' : '裝甲典藏館_全機體資料庫.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    showToast('已匯出 CSV 典藏清單');
  }

  /* --------------------------------------------------------------------------
     State Mutations: Save & Compare
     -------------------------------------------------------------------------- */
  function toggleSaveTank(tankId) {
    var tank = getTankById(tankId);
    if (!tank) return;
    var idx = state.savedIds.indexOf(tankId);
    if (idx === -1) {
      state.savedIds.push(tankId);
      showToast('已收藏「' + tank.name + '」至典藏夾');
    } else {
      state.savedIds.splice(idx, 1);
      showToast('已從典藏夾移除「' + tank.name + '」');
    }
    saveStoredArray(STORAGE_SAVED_KEY, state.savedIds);
    renderCollectionDrawer();
    renderCatalog();
    if (state.activeTankId === tankId) {
      openTankDossier(tankId, false);
    }
  }

  function toggleCompareTank(tankId) {
    var tank = getTankById(tankId);
    if (!tank) return;
    var idx = state.compareIds.indexOf(tankId);
    if (idx !== -1) {
      state.compareIds.splice(idx, 1);
      showToast('已從比對室移除「' + tank.name + '」');
    } else {
      if (state.compareIds.length >= 3) {
        showToast('規格比對室最多同時並列 3 款機體，請先移除其中一款');
        return;
      }
      state.compareIds.push(tankId);
      showToast('已將「' + tank.name + '」加入規格比對室');
    }
    saveStoredArray(STORAGE_COMPARE_KEY, state.compareIds);
    renderCollectionDrawer();
    renderCatalog();
    renderCompare();
    if (state.activeTankId === tankId) {
      openTankDossier(tankId, false);
    }
  }

  /* --------------------------------------------------------------------------
     SPA Hash Router
     -------------------------------------------------------------------------- */
  function setActiveRoute(routeName) {
    var validRoutes = ['archive', 'silhouettes', 'materials', 'compare', 'battle'];
    if (validRoutes.indexOf(routeName) === -1) routeName = 'archive';

    if (state.route === 'battle' && routeName !== 'battle' && window.ArmorBattleMode) {
      window.ArmorBattleMode.pauseIfPlaying();
    }

    state.route = routeName;

    var views = document.querySelectorAll('.spa-view');
    for (var i = 0; i < views.length; i++) {
      var isMatch = views[i].getAttribute('data-view') === routeName;
      views[i].hidden = !isMatch;
    }

    var navLinks = document.querySelectorAll('[data-route]');
    for (var j = 0; j < navLinks.length; j++) {
      var linkRoute = navLinks[j].getAttribute('data-route');
      if (navLinks[j].classList.contains('nav-link') || navLinks[j].classList.contains('mobile-nav-link')) {
        navLinks[j].classList.toggle('is-active', linkRoute === routeName);
      }
    }

    // Close mobile menu on route change
    var mobilePanel = document.getElementById('mobile-nav-panel');
    var mobileBtn = document.getElementById('mobile-menu-btn');
    if (mobilePanel) mobilePanel.hidden = true;
    if (mobileBtn) mobileBtn.setAttribute('aria-expanded', 'false');

    if (routeName === 'compare') {
      renderCompare();
    }
    if (routeName === 'battle' && window.ArmorBattleMode) {
      window.ArmorBattleMode.init();
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function handleHashChange() {
    var hash = window.location.hash || '#/archive';
    if (hash.indexOf('#/tank/') === 0) {
      var tankId = hash.replace('#/tank/', '').trim();
      setActiveRoute(state.route || 'archive');
      if (getTankById(tankId)) {
        openTankDossier(tankId, false);
      }
      return;
    }

    closeTankDossier();
    var cleanRoute = hash.replace(/^#\/?/, '').split('/')[0] || 'archive';
    setActiveRoute(cleanRoute);
  }

  /* --------------------------------------------------------------------------
     Initialize Select Options & Bind Events
     -------------------------------------------------------------------------- */
  function populateFilterControls() {
    var silSelect = document.getElementById('filter-silhouette');
    var matSelect = document.getElementById('filter-material');

    if (silSelect) {
      DATA.silhouettes.forEach(function (s) {
        var opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = s.name;
        silSelect.appendChild(opt);
      });
    }

    if (matSelect) {
      DATA.materials.forEach(function (m) {
        var opt = document.createElement('option');
        opt.value = m.id;
        opt.textContent = m.name;
        matSelect.appendChild(opt);
      });
    }
  }

  function resetFilters() {
    state.search = '';
    state.silhouette = 'all';
    state.material = 'all';
    state.region = 'all';
    state.sort = 'accession';

    var searchInput = document.getElementById('archive-search');
    var silSelect = document.getElementById('filter-silhouette');
    var matSelect = document.getElementById('filter-material');
    var regSelect = document.getElementById('filter-region');
    var sortSelect = document.getElementById('filter-sort');

    if (searchInput) searchInput.value = '';
    if (silSelect) silSelect.value = 'all';
    if (matSelect) matSelect.value = 'all';
    if (regSelect) regSelect.value = 'all';
    if (sortSelect) sortSelect.value = 'accession';

    renderCatalog();
  }

  function bindEvents() {
    window.addEventListener('hashchange', handleHashChange);

    // Hero scroll CTA
    var scrollBtn = document.getElementById('scroll-to-catalog-btn');
    if (scrollBtn) {
      scrollBtn.addEventListener('click', function () {
        var anchor = document.getElementById('catalog-anchor');
        if (anchor) anchor.scrollIntoView({ behavior: 'smooth' });
      });
    }

    // Mobile menu toggle
    var mobileBtn = document.getElementById('mobile-menu-btn');
    var mobilePanel = document.getElementById('mobile-nav-panel');
    if (mobileBtn && mobilePanel) {
      mobileBtn.addEventListener('click', function () {
        var isHidden = mobilePanel.hidden;
        mobilePanel.hidden = !isHidden;
        mobileBtn.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
      });
    }

    // Display mode toggle (Grid / Table)
    var gridBtn = document.getElementById('mode-grid-btn');
    var tableBtn = document.getElementById('mode-table-btn');
    if (gridBtn && tableBtn) {
      gridBtn.addEventListener('click', function () {
        state.displayMode = 'grid';
        gridBtn.classList.add('is-active');
        gridBtn.setAttribute('aria-pressed', 'true');
        tableBtn.classList.remove('is-active');
        tableBtn.setAttribute('aria-pressed', 'false');
        renderCatalog();
      });
      tableBtn.addEventListener('click', function () {
        state.displayMode = 'table';
        tableBtn.classList.add('is-active');
        tableBtn.setAttribute('aria-pressed', 'true');
        gridBtn.classList.remove('is-active');
        gridBtn.setAttribute('aria-pressed', 'false');
        renderCatalog();
      });
    }

    // Filter controls
    var searchInput = document.getElementById('archive-search');
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        state.search = e.target.value;
        renderCatalog();
      });
    }

    var silSelect = document.getElementById('filter-silhouette');
    if (silSelect) {
      silSelect.addEventListener('change', function (e) {
        state.silhouette = e.target.value;
        renderCatalog();
      });
    }

    var matSelect = document.getElementById('filter-material');
    if (matSelect) {
      matSelect.addEventListener('change', function (e) {
        state.material = e.target.value;
        renderCatalog();
      });
    }

    var regSelect = document.getElementById('filter-region');
    if (regSelect) {
      regSelect.addEventListener('change', function (e) {
        state.region = e.target.value;
        renderCatalog();
      });
    }

    var sortSelect = document.getElementById('filter-sort');
    if (sortSelect) {
      sortSelect.addEventListener('change', function (e) {
        state.sort = e.target.value;
        renderCatalog();
      });
    }

    var resetBtn = document.getElementById('reset-filters-btn');
    var emptyResetBtn = document.getElementById('empty-reset-btn');
    if (resetBtn) resetBtn.addEventListener('click', resetFilters);
    if (emptyResetBtn) emptyResetBtn.addEventListener('click', resetFilters);

    // Dossier modal controls
    var dossierClose = document.getElementById('dossier-close-btn');
    var dossierPrev = document.getElementById('dossier-prev-btn');
    var dossierNext = document.getElementById('dossier-next-btn');
    var dossierModal = document.getElementById('dossier-modal');
    if (dossierClose) dossierClose.addEventListener('click', closeTankDossier);
    if (dossierPrev) dossierPrev.addEventListener('click', function () { stepTankDossier(-1); });
    if (dossierNext) dossierNext.addEventListener('click', function () { stepTankDossier(1); });
    if (dossierModal) {
      dossierModal.addEventListener('click', function (e) {
        if (e.target === dossierModal) closeTankDossier();
      });
    }

    // Lightbox controls
    var lbClose = document.getElementById('lightbox-close-btn');
    var lbModal = document.getElementById('lightbox-modal');
    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    if (lbModal) {
      lbModal.addEventListener('click', function (e) {
        if (e.target === lbModal) closeLightbox();
      });
    }

    // Collection drawer controls
    var openDrawerBtn = document.getElementById('open-collection-btn');
    var closeDrawerBtn = document.getElementById('close-collection-btn');
    var drawerBackdrop = document.getElementById('collection-drawer');
    var compareSavedBtn = document.getElementById('compare-saved-btn');
    var exportCsvBtn = document.getElementById('export-csv-btn');
    var clearSavedBtn = document.getElementById('clear-saved-btn');

    if (openDrawerBtn) openDrawerBtn.addEventListener('click', openCollectionDrawer);
    if (closeDrawerBtn) closeDrawerBtn.addEventListener('click', closeCollectionDrawer);
    if (drawerBackdrop) {
      drawerBackdrop.addEventListener('click', function (e) {
        if (e.target === drawerBackdrop) closeCollectionDrawer();
      });
    }

    if (compareSavedBtn) {
      compareSavedBtn.addEventListener('click', function () {
        if (state.savedIds.length === 0) {
          showToast('請先收藏至少一款機體再帶入比對室');
          return;
        }
        state.compareIds = state.savedIds.slice(0, 3);
        saveStoredArray(STORAGE_COMPARE_KEY, state.compareIds);
        closeCollectionDrawer();
        window.location.hash = '#/compare';
        renderCollectionDrawer();
        renderCatalog();
        renderCompare();
        showToast('已將典藏夾前 ' + state.compareIds.length + ' 款機體帶入規格比對室');
      });
    }

    if (exportCsvBtn) exportCsvBtn.addEventListener('click', exportCollectionCsv);

    if (clearSavedBtn) {
      clearSavedBtn.addEventListener('click', function () {
        if (state.savedIds.length === 0) return;
        state.savedIds = [];
        saveStoredArray(STORAGE_SAVED_KEY, state.savedIds);
        renderCollectionDrawer();
        renderCatalog();
        showToast('已清空個人典藏夾');
      });
    }

    // Delegated click handlers across the SPA
    document.addEventListener('click', function (e) {
      var target = e.target;

      var openTankEl = target.closest('[data-open-tank]');
      if (openTankEl) {
        closeCollectionDrawer();
        openTankDossier(openTankEl.getAttribute('data-open-tank'), true);
        return;
      }

      var saveEl = target.closest('[data-toggle-save]');
      if (saveEl) {
        toggleSaveTank(saveEl.getAttribute('data-toggle-save'));
        return;
      }

      var compareEl = target.closest('[data-toggle-compare]');
      if (compareEl) {
        toggleCompareTank(compareEl.getAttribute('data-toggle-compare'));
        return;
      }

      var silFilterEl = target.closest('[data-filter-by-silhouette]');
      if (silFilterEl) {
        var silId = silFilterEl.getAttribute('data-filter-by-silhouette');
        resetFilters();
        state.silhouette = silId;
        var silDrop = document.getElementById('filter-silhouette');
        if (silDrop) silDrop.value = silId;
        window.location.hash = '#/archive';
        renderCatalog();
        window.setTimeout(function () {
          var anchor = document.getElementById('catalog-anchor');
          if (anchor) anchor.scrollIntoView({ behavior: 'smooth' });
        }, 60);
        return;
      }

      var matFilterEl = target.closest('[data-filter-by-material]');
      if (matFilterEl) {
        var matId = matFilterEl.getAttribute('data-filter-by-material');
        resetFilters();
        state.material = matId;
        var matDrop = document.getElementById('filter-material');
        if (matDrop) matDrop.value = matId;
        window.location.hash = '#/archive';
        renderCatalog();
        window.setTimeout(function () {
          var anchor = document.getElementById('catalog-anchor');
          if (anchor) anchor.scrollIntoView({ behavior: 'smooth' });
        }, 60);
        return;
      }

      var deployBattleEl = target.closest('[data-deploy-battle]');
      if (deployBattleEl) {
        var deployId = deployBattleEl.getAttribute('data-deploy-battle');
        closeTankDossier();
        if (window.ArmorBattleMode) {
          window.ArmorBattleMode.init();
          window.ArmorBattleMode.selectPlayerTank(deployId);
        }
        window.location.hash = '#/battle';
        return;
      }

      var clearSlotEl = target.closest('[data-clear-compare-slot]');
      if (clearSlotEl) {
        var slotIdx = parseInt(clearSlotEl.getAttribute('data-clear-compare-slot'), 10);
        if (!isNaN(slotIdx)) {
          state.compareIds.splice(slotIdx, 1);
          saveStoredArray(STORAGE_COMPARE_KEY, state.compareIds);
          renderCollectionDrawer();
          renderCatalog();
          renderCompare();
        }
      }
    });

    // Delegated change handler for Comparison Studio dropdown pickers
    document.addEventListener('change', function (e) {
      var picker = e.target.closest('[data-compare-slot]');
      if (!picker) return;
      var slotIdx = parseInt(picker.getAttribute('data-compare-slot'), 10);
      var newId = picker.value;
      var nextIds = state.compareIds.slice();

      if (!newId) {
        nextIds.splice(slotIdx, 1);
      } else {
        // Avoid duplicates
        var existingIdx = nextIds.indexOf(newId);
        if (existingIdx !== -1 && existingIdx !== slotIdx) {
          showToast('該款機體已在比對清單中');
          renderCompare();
          return;
        }
        nextIds[slotIdx] = newId;
        nextIds = nextIds.filter(Boolean);
      }

      state.compareIds = nextIds.slice(0, 3);
      saveStoredArray(STORAGE_COMPARE_KEY, state.compareIds);
      renderCollectionDrawer();
      renderCatalog();
      renderCompare();
    });

    // Keyboard navigation (Escape, ArrowLeft, ArrowRight, Enter on clickable plates)
    document.addEventListener('keydown', function (e) {
      var lb = document.getElementById('lightbox-modal');
      var dossier = document.getElementById('dossier-modal');
      var drawer = document.getElementById('collection-drawer');

      if (e.key === 'Escape') {
        if (lb && !lb.hidden) {
          closeLightbox();
        } else if (dossier && !dossier.hidden) {
          closeTankDossier();
        } else if (drawer && !drawer.hidden) {
          closeCollectionDrawer();
        }
        return;
      }

      if (dossier && !dossier.hidden && (!lb || lb.hidden)) {
        if (e.key === 'ArrowLeft') {
          stepTankDossier(-1);
        } else if (e.key === 'ArrowRight') {
          stepTankDossier(1);
        }
      }

      if (e.key === 'Enter' && e.target && e.target.hasAttribute('data-open-tank')) {
        openTankDossier(e.target.getAttribute('data-open-tank'), true);
      }
    });
  }

  /* --------------------------------------------------------------------------
     Interactive Cursor-Tracking Image Motion (60fps Lerp Parallax & Tilt)
     -------------------------------------------------------------------------- */
  function initInteractiveImageMotion() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    var MOTION_SELECTOR = [
      '.hero-image-frame',
      '.plate-media',
      '.swatch-visual',
      '.dossier-main-plate',
      '.compare-thumb',
      '.silhouette-blueprint',
      '.lightbox-figure'
    ].join(', ');

    var activeItems = new Map();
    var rafId = null;

    function getMotionConfig(el) {
      if (el.classList.contains('lightbox-figure')) {
        return { scale: 1.07, panX: 28, panY: 20, tilt: 0 };
      }
      if (el.classList.contains('hero-image-frame')) {
        return { scale: 1.08, panX: 22, panY: 16, tilt: 4.5 };
      }
      if (el.classList.contains('dossier-main-plate')) {
        return { scale: 1.12, panX: 26, panY: 20, tilt: 4.0 };
      }
      if (el.classList.contains('silhouette-blueprint')) {
        return { scale: 1.05, panX: 14, panY: 10, tilt: 4.5 };
      }
      return { scale: 1.09, panX: 18, panY: 14, tilt: 5.5 };
    }

    function applyStyles(el, item) {
      var cfg = item.cfg;
      var panX = (-item.cx * cfg.panX * 2).toFixed(2);
      var panY = (-item.cy * cfg.panY * 2).toFixed(2);
      var tiltX = (-item.cy * cfg.tilt * 2).toFixed(2);
      var tiltY = (item.cx * cfg.tilt * 2).toFixed(2);
      var glareX = ((item.cx + 0.5) * 100).toFixed(1);
      var glareY = ((item.cy + 0.5) * 100).toFixed(1);

      el.style.setProperty('--pan-x', panX + 'px');
      el.style.setProperty('--pan-y', panY + 'px');
      el.style.setProperty('--img-scale', item.cScale.toFixed(4));
      el.style.setProperty('--tilt-x', tiltX + 'deg');
      el.style.setProperty('--tilt-y', tiltY + 'deg');
      el.style.setProperty('--glare-x', glareX + '%');
      el.style.setProperty('--glare-y', glareY + '%');
    }

    function resetStyles(el) {
      el.classList.remove('is-motion-active');
      el.style.removeProperty('--pan-x');
      el.style.removeProperty('--pan-y');
      el.style.removeProperty('--img-scale');
      el.style.removeProperty('--tilt-x');
      el.style.removeProperty('--tilt-y');
      el.style.removeProperty('--glare-x');
      el.style.removeProperty('--glare-y');
    }

    function tick() {
      var needsNextFrame = false;

      activeItems.forEach(function (item, el) {
        if (!document.body.contains(el)) {
          activeItems.delete(el);
          return;
        }

        var ease = item.hovered ? 0.16 : 0.12;
        item.cx += (item.tx - item.cx) * ease;
        item.cy += (item.ty - item.cy) * ease;
        item.cScale += (item.tScale - item.cScale) * ease;

        applyStyles(el, item);

        var settled =
          !item.hovered &&
          Math.abs(item.cx) < 0.002 &&
          Math.abs(item.cy) < 0.002 &&
          Math.abs(item.cScale - 1) < 0.002;

        if (settled) {
          resetStyles(el);
          activeItems.delete(el);
        } else {
          needsNextFrame = true;
        }
      });

      if (needsNextFrame) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    function ensureLoop() {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    var currentTarget = null;

    function releaseTarget(el) {
      if (!el) return;
      var item = activeItems.get(el);
      if (item) {
        item.hovered = false;
        item.tx = 0;
        item.ty = 0;
        item.tScale = 1;
        ensureLoop();
      }
    }

    document.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;

      var frame = e.target && e.target.closest ? e.target.closest(MOTION_SELECTOR) : null;

      if (currentTarget && currentTarget !== frame) {
        releaseTarget(currentTarget);
      }
      currentTarget = frame;

      if (!frame) return;

      var rect = frame.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      var nx = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
      var ny = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));

      var item = activeItems.get(frame);
      if (!item) {
        var cfg = getMotionConfig(frame);
        item = {
          cfg: cfg,
          hovered: true,
          tx: nx,
          ty: ny,
          tScale: cfg.scale,
          cx: 0,
          cy: 0,
          cScale: 1
        };
        activeItems.set(frame, item);
      } else {
        item.hovered = true;
        item.tx = nx;
        item.ty = ny;
        item.tScale = item.cfg.scale;
      }

      frame.classList.add('is-motion-active');
      ensureLoop();
    }, { passive: true });

    document.addEventListener('pointerleave', function () {
      if (currentTarget) {
        releaseTarget(currentTarget);
        currentTarget = null;
      }
    });

    window.addEventListener('blur', function () {
      activeItems.forEach(function (_, el) {
        releaseTarget(el);
      });
      currentTarget = null;
    });
  }

  /* --------------------------------------------------------------------------
     Bootstrap
     -------------------------------------------------------------------------- */
  function init() {
    populateFilterControls();
    renderCatalog();
    renderSilhouettes();
    renderMaterials();
    renderCompare();
    renderCollectionDrawer();
    bindEvents();
    initInteractiveImageMotion();
    if (window.ArmorBattleMode) {
      window.ArmorBattleMode.init();
    }
    handleHashChange();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
