// Bloodify's explicit queue takes priority over the remaining album.
export class Queue {
  past = [];
  mine = [];
  rest = [];
  context = [];
  repeat = "Off";
  shuffle = false;
  leave() {
    if (this.now) {
      this.past.push(this.now);
      if (this.past.length > 200) this.past.shift();
    }
  }
  start(list, track) {
    this.leave();
    this.context = [...list];
    this.now = track;
    this.deal();
  }
  deal() {
    const index = this.context.indexOf(this.now);
    this.rest = this.shuffle
      ? this.context.filter((t) => t !== this.now)
      : this.context.slice(index + 1);
    if (this.shuffle) this.mix();
  }
  mix() {
    for (let i = this.rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.rest[i], this.rest[j]] = [this.rest[j], this.rest[i]];
    }
  }
  next(manual = true) {
    if (!manual && this.repeat === "One") return this.now;
    if (!this.mine.length && !this.rest.length && this.repeat !== "Off") {
      this.rest = [...this.context];
      if (this.shuffle) {
        this.mix();
        if (this.rest[0] === this.now) this.rest.push(this.rest.shift());
      }
    }
    const track = this.mine.shift() || this.rest.shift();
    if (track) {
      this.leave();
      this.now = track;
    }
    return track;
  }
  back() {
    if (!this.past.length) return;
    this.mine.unshift(this.now);
    return (this.now = this.past.pop());
  }
}
