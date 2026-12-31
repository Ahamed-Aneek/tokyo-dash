const toggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
toggle.addEventListener('click', () => {
  const open = navigation.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) {
    navigation.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }
});

const dialog = document.querySelector('#order-dialog');
const cartView = document.querySelector('#cart');
const review = document.querySelector('#review');
const checkout = document.querySelector('#checkout');
const orderActions = document.querySelector('#order-actions');
const items = new Map();

function renderCart() {
  cartView.replaceChildren();
  let total = 0;
  if (!items.size) {
    const empty = document.createElement('p');
    empty.className = 'cart-row';
    empty.textContent = 'Your order is empty. Choose something from the menu.';
    cartView.append(empty);
  }
  for (const [name, item] of items) {
    total += item.price * item.qty;
    const row = document.createElement('div');
    row.className = 'cart-row';
    const label = document.createElement('span');
    label.textContent = name + ' · $' + (item.price * item.qty);
    const controls = document.createElement('div');
    controls.className = 'qty';
    for (const delta of [-1, 1]) {
      const button = document.createElement('button');
      button.textContent = delta < 0 ? '−' : '+';
      button.setAttribute('aria-label', (delta < 0 ? 'Remove one ' : 'Add one ') + name);
      button.addEventListener('click', () => {
        item.qty += delta;
        if (item.qty <= 0) items.delete(name);
        renderCart();
      });
      if (delta > 0) {
        const count = document.createElement('span');
        count.textContent = item.qty;
        controls.append(count);
      }
      controls.append(button);
    }
    row.append(label, controls);
    cartView.append(row);
  }
  if (items.size) {
    const sum = document.createElement('div');
    sum.className = 'cart-row';
    sum.textContent = 'Total · $' + total;
    sum.style.fontWeight = '700';
    cartView.append(sum);
  }
  checkout.disabled = !items.size;
}
function openOrder() {
  review.hidden = true;
  review.replaceChildren();
  orderActions.hidden = false;
  orderActions.style.display = 'flex';
  renderCart();
  if (!dialog.open) dialog.showModal();
}
document.querySelectorAll('[data-order]').forEach(button => button.addEventListener('click', openOrder));
document.querySelectorAll('[data-add]').forEach(button => button.addEventListener('click', () => {
  const name = button.dataset.add;
  const item = items.get(name) || {price: Number(button.dataset.price), qty: 0};
  item.qty++;
  items.set(name, item);
  openOrder();
}));
document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());
document.querySelector('#browse').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  }
});
checkout.addEventListener('click', () => {
  if (!items.size) return;
  orderActions.style.display = 'none';
  review.hidden = false;
  review.innerHTML = '<form><label for="customer-name">Your name</label><input id="customer-name" required autocomplete="name"><label for="address">Delivery address</label><textarea id="address" required autocomplete="street-address" rows="3"></textarea><button class="primary" type="submit">Prepare email order</button><p id="email-note" role="status"></p></form>';
  review.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const lines = [...items].map(([name, item]) => item.qty + ' × ' + name + ' ($' + item.price + ' each)');
    const total = [...items.values()].reduce((sum, item) => sum + item.price * item.qty, 0);
    const body = 'Name: ' + review.querySelector('#customer-name').value + '\nAddress: ' + review.querySelector('#address').value + '\n\n' + lines.join('\n') + '\nTotal: $' + total;
    const link = document.createElement('a');
    link.href = 'mailto:hello@tokyodash.example?subject=' + encodeURIComponent('TokyoDash order') + '&body=' + encodeURIComponent(body);
    link.click();
    review.querySelector('#email-note').textContent = 'Your email app should open with the order details. Please send the email to complete the request.';
  });
});

// Keep the gallery fully visible if GSAP is unavailable or motion is reduced.
const gallery = document.querySelector('#gallery');
if (gallery && window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const galleryMotion = gsap.matchMedia();
  galleryMotion.add('(prefers-reduced-motion: no-preference)', () => {
    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: gallery,
        start: 'top 82%',
        once: true
      }
    });
    timeline
      .from(gallery.querySelectorAll('.eyebrow, h2'), {
        y: 20, opacity: 0, duration: 0.55, stagger: 0.1, ease: 'power2.out'
      })
      .from(gallery.querySelectorAll('.gallery-tile'), {
        clipPath: 'inset(100% 0% 0% 0%)',
        y: 24, duration: 0.75, stagger: 0.14, ease: 'power3.out',
        clearProps: 'clipPath,transform'
      }, '-=0.2');

    const cleanups = [];
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      gallery.querySelectorAll('.gallery-tile').forEach(tile => {
        const image = tile.querySelector('img');
        const enter = () => gsap.to(image, {scale: 1.06, duration: 0.45, ease: 'power2.out', overwrite: true});
        const leave = () => gsap.to(image, {scale: 1, duration: 0.5, ease: 'power2.out', overwrite: true});
        tile.addEventListener('pointerenter', enter);
        tile.addEventListener('pointerleave', leave);
        cleanups.push(() => {
          tile.removeEventListener('pointerenter', enter);
          tile.removeEventListener('pointerleave', leave);
          gsap.killTweensOf(image);
          gsap.set(image, {clearProps: 'transform'});
        });
      });
    }
    return () => cleanups.forEach(cleanup => cleanup());
  });
}
