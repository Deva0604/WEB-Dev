const getEndOfDay = (date) => {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end;
};

const parseDateRange = (start, end) => {
  const range = {};

  if (start) {
    range.$gte = new Date(start);
  }

  if (end) {
    range.$lte = getEndOfDay(new Date(end));
  }

  return range;
};

const monthDateBounds = (year, month) => {
  const monthIndex = Number(month) - 1;
  const start = new Date(Date.UTC(Number(year), monthIndex, 1));
  const end = new Date(Date.UTC(Number(year), monthIndex + 1, 0, 23, 59, 59, 999));
  return { start, end };
};

module.exports = {
  parseDateRange,
  monthDateBounds
};
