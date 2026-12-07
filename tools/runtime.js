/* Minimal standalone runtime for a single Design Component (.dc.html) template.
   Interprets <x-dc> markup ({{holes}}, <sc-if>, <sc-for>, event bindings) with Preact. */
(function () {
  var h = preact.h;

  var HOLE = /\{\{\s*([^}]*?)\s*\}\}/g;
  var WHOLE = /^\s*\{\{\s*([^}]*?)\s*\}\}\s*$/;

  function parseParts(str) {
    var parts = [], last = 0, m;
    HOLE.lastIndex = 0;
    while ((m = HOLE.exec(str))) {
      if (m.index > last) parts.push({ lit: str.slice(last, m.index) });
      parts.push({ path: m[1] });
      last = m.index + m[0].length;
    }
    if (last < str.length) parts.push({ lit: str.slice(last) });
    return parts;
  }

  function lookup(path, scope) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (path === 'undefined' || path === '') return undefined;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var q = /^(['"])(.*)\1$/.exec(path);
    if (q) return q[2];
    var segs = path.split('.');
    var cur = scope;
    for (var i = 0; i < segs.length; i++) {
      if (cur == null) return undefined;
      cur = cur[segs[i]];
    }
    return cur;
  }

  function str(v) { return v == null || v === false ? '' : String(v); }

  function evalParts(parts, scope) {
    var out = '';
    for (var i = 0; i < parts.length; i++) out += parts[i].lit != null ? parts[i].lit : str(lookup(parts[i].path, scope));
    return out;
  }

  // ---- compile the template DOM once into a light descriptor tree ----
  function compileChildren(node) {
    var out = [];
    for (var c = node.firstChild; c; c = c.nextSibling) {
      var d = compile(c);
      if (d) out.push(d);
    }
    return out;
  }

  function compile(node) {
    if (node.nodeType === 3) {
      var t = node.nodeValue;
      return { k: 'text', parts: parseParts(t) };
    }
    if (node.nodeType !== 1) return null;
    var tag = node.localName;
    if (tag === 'sc-if') {
      var m = WHOLE.exec(node.getAttribute('value') || '');
      return { k: 'if', path: m ? m[1] : '', kids: compileChildren(node) };
    }
    if (tag === 'sc-for') {
      var ml = WHOLE.exec(node.getAttribute('list') || '');
      return { k: 'for', path: ml ? ml[1] : '', as: node.getAttribute('as') || 'item', kids: compileChildren(node) };
    }
    var isText = tag === 'textarea' || (tag === 'input' && !/^(checkbox|radio|button|submit)$/i.test(node.getAttribute('type') || ''));
    var attrs = [];
    for (var i = 0; i < node.attributes.length; i++) {
      var a = node.attributes[i], name = a.name, val = a.value;
      if (name.indexOf('hint-') === 0) continue;
      var lname = name.toLowerCase();
      if (lname.slice(0, 2) === 'on') {
        name = lname;
        if (name === 'onchange' && isText) name = 'oninput'; // React-style onChange fires per keystroke
      }
      var w = WHOLE.exec(val);
      if (w) attrs.push({ n: name, path: w[1] });
      else if (val.indexOf('{{') >= 0) attrs.push({ n: name, parts: parseParts(val) });
      else attrs.push({ n: name, lit: val });
    }
    return { k: 'el', tag: tag, attrs: attrs, kids: tag === 'textarea' ? [] : compileChildren(node.content || node) };
  }

  // ---- render descriptors to Preact vnodes ----
  function renderList(list, scope, out) {
    for (var i = 0; i < list.length; i++) renderOne(list[i], scope, out);
    return out;
  }

  function renderOne(d, scope, out) {
    if (d.k === 'text') {
      if (d.parts.length === 1 && d.parts[0].lit != null) out.push(d.parts[0].lit);
      else out.push(evalParts(d.parts, scope));
      return;
    }
    if (d.k === 'if') {
      if (lookup(d.path, scope)) renderList(d.kids, scope, out);
      return;
    }
    if (d.k === 'for') {
      var list = lookup(d.path, scope) || [];
      for (var j = 0; j < list.length; j++) {
        var s = Object.create(scope);
        s[d.as] = list[j];
        s.$index = j;
        renderList(d.kids, s, out);
      }
      return;
    }
    var props = {};
    for (var i = 0; i < d.attrs.length; i++) {
      var a = d.attrs[i];
      props[a.n] = a.lit != null ? a.lit : a.parts ? evalParts(a.parts, scope) : lookup(a.path, scope);
    }
    out.push(h(d.tag, props, renderList(d.kids, scope, [])));
  }

  var compiled = null;

  function DCLogic(props) { preact.Component.call(this, props); }
  DCLogic.prototype = Object.create(preact.Component.prototype);
  DCLogic.prototype.constructor = DCLogic;
  DCLogic.prototype.renderVals = function () { return {}; };
  DCLogic.prototype.render = function () {
    var vals = this.renderVals() || {};
    return h(preact.Fragment, null, renderList(compiled, vals, []));
  };

  window.DCLogic = DCLogic;
  window.__dcMount = function (Component, props) {
    var tpl = document.getElementById('dc-template');
    compiled = compileChildren(tpl.content);
    var root = document.getElementById('dc-root');
    preact.render(h(Component, props), root);
  };
})();
