import { test, expect } from '@playwright/test'

async function open(page) {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Explore workshops' })).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(6)
  await page.evaluate(() => document.fonts.ready)
}

const button = (page, name) => page.getByRole('button', { name, exact: true })
const workshop = (page, name) => page.getByRole('article').filter({ hasText: name })

async function snapshot(page, filename) {
  if (process.env.SCREENSHOTS) {
    await page.mouse.move(0, 0)
    await page.screenshot({ path: '../screenshots/' + filename + '.png', fullPage: true })
  }
}

async function cancel(page, name, label) {
  await button(page, name).click()
  await button(page, label).click()
  await button(page, 'Yes, ' + label.toLowerCase()).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

test('the directory can be searched, filtered and reset', async ({ page }) => {
  await open(page)
  await snapshot(page, 'discover')
  await button(page, 'Design').click()
  await expect(page.getByRole('article')).toHaveCount(2)
  await page.getByRole('searchbox').fill('studio mai')
  await expect(page.getByRole('article')).toHaveCount(1)
  await page.getByRole('searchbox').fill('this cannot match')
  await button(page, 'Clear filters').click()
  await page.getByRole('checkbox').check()
  await expect(page.getByRole('article')).toHaveCount(5)
  await expect(page.getByText('Waitlist only')).toHaveCount(0)
})

test('two browser profiles share capacity and promote the waiting visitor', async ({ page, browser, baseURL }) => {
  const second = await browser.newPage({ baseURL, viewport: { width: 1440, height: 1050 } })
  const name = 'Inside PostgreSQL'
  try {
    await open(page)
    await expect(workshop(page, name)).toContainText('1 seat left')
    await button(page, name).click()
    await button(page, 'Reserve seat').click()
    await expect(workshop(page, name)).toContainText('Seat confirmed')
    await page.reload()
    await expect(workshop(page, name)).toContainText('Seat confirmed')

    await open(second)
    await button(second, name).click()
    await button(second, 'Join waitlist').click()
    await expect(workshop(second, name)).toContainText('Waitlist #1')
    await second.reload()
    await expect(workshop(second, name)).toContainText('Waitlist #1')
    await button(second, name).click()
    await snapshot(second, 'waitlist')
    await second.keyboard.press('Escape')
    await expect(second.getByRole('dialog')).toHaveCount(0)

    await cancel(page, name, 'Cancel booking')
    await second.reload()
    await second.getByRole('button', { name: /My bookings/ }).click()
    await expect(second.getByRole('article')).toHaveCount(1)
    await expect(workshop(second, name)).toContainText('Seat confirmed')
    await cancel(second, name, 'Cancel booking')
    await expect(second.getByText('No bookings yet')).toBeVisible()
  } finally {
    for (const profile of [page, second]) {
      const data = await (await profile.request.get('/api/workshops')).json()
      const entry = data.find(w => w.title === name && w.status)
      if (entry) await profile.request.delete('/api/workshops/' + entry.id + '/booking')
    }
    await second.close()
  }
})

test('a phone user can join a full workshop and leave the queue', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page)
  const title = 'The art of data storytelling'
  try {
    await button(page, title).click()
    await button(page, 'Join waitlist').click()
    await expect(workshop(page, title)).toContainText('Waitlist #1')
    await page.reload()
    await expect(workshop(page, title)).toContainText('Waitlist #1')
    await page.getByRole('button', { name: /My bookings/ }).click()
    await snapshot(page, 'mobile')
    await expect(page.getByRole('article')).toHaveCount(1)
    await expect.poll(() => page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(390)
    await cancel(page, title, 'Leave waitlist')
    await expect(page.getByText('No bookings yet')).toBeVisible()
  } finally {
    const data = await (await page.request.get('/api/workshops')).json()
    const entry = data.find(w => w.title === title && w.status)
    if (entry) await page.request.delete('/api/workshops/' + entry.id + '/booking')
  }
})
