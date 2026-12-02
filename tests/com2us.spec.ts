import { test, expect } from '@playwright/test';

test.use({ locale: 'ko-KR' });   // 브라우저 언어를 한국어로 설정

// 모든 테스트 시작 전에 실행: 쿠키 팝업이 뜨면 자동으로 닫기
test.beforeEach(async ({ page }) => {
  await page.addLocatorHandler(
    page.getByText('모두 거부', { exact: true }),
    async (button) => {
      await button.click();
    }
  );
});

test('TC-01 메인 페이지 정상 접속', async ({ page }) => {
  // 메인 페이지 접속
  const response = await page.goto('https://www.com2us.com/');

  // 확인 1: 응답 코드가 200(정상)인지
  expect(response?.status()).toBe(200);

  // 확인 2: 페이지 제목에 '컴투스'가 들어 있는지
  await expect(page).toHaveTitle(/컴투스/);
});

test('TC-02 메인 페이지 콘솔 에러 없음', async ({ page }) => {
  // 에러를 모아둘 빈 목록
  const errors: string[] = [];

  // 콘솔에 에러가 찍히면 목록에 추가
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  // 페이지 스크립트 자체에서 에러가 나도 목록에 추가
  page.on('pageerror', (err) => errors.push(err.message));

  // 메인 페이지 접속 후 로딩이 끝날 때까지 대기
  await page.goto('https://www.com2us.com/');
  await page.waitForLoadState('load');

  // 확인: 에러 목록이 비어 있어야 함
  expect(errors).toEqual([]);
});

test('TC-03 컴투스 메뉴에 마우스를 올리면 하위 메뉴 표시', async ({ page }) => {
  await page.goto('https://www.com2us.com/');

  // 상단 메뉴('IR'이 들어 있는 목록) 안의 '컴투스'에 마우스 올리기
  const topMenu = page.getByRole('list').filter({ has: page.getByRole('link', { name: 'IR' }) });
  await topMenu.getByRole('link', { name: '컴투스', exact: true }).hover();

  // 확인: 하위 메뉴가 화면에 보이는지
  await expect(page.getByRole('link', { name: '게임사업' })).toBeVisible();
  await expect(page.getByRole('link', { name: '연혁' })).toBeVisible();
  await expect(page.getByRole('link', { name: '기업 소식' })).toBeVisible();
});

test('TC-04 하위 메뉴 게임사업 클릭 시 게임사업 페이지로 이동', async ({ page }) => {
  await page.goto('https://www.com2us.com/');

  // 상단 '컴투스' 메뉴에 마우스 올리기
  const topMenu = page.getByRole('list').filter({ has: page.getByRole('link', { name: 'IR' }) });
  await topMenu.getByRole('link', { name: '컴투스', exact: true }).hover();

  // 하위 메뉴 '게임사업' 클릭
  await page.getByRole('link', { name: '게임사업' }).click();

  // 확인: 주소가 게임사업 페이지로 바뀌었는지
  await expect(page).toHaveURL(/about\/game-business/);
});

test('TC-05 채용 메뉴 클릭 시 새 탭으로 채용 사이트 열림', async ({ page, context }) => {
  await page.goto('https://www.com2us.com/');

  const topMenu = page.getByRole('list').filter({ has: page.getByRole('link', { name: 'IR' }) });

  // 새 탭이 열리기를 기다릴 준비
  const newTabPromise = context.waitForEvent('page');

  // '채용' 클릭
  await topMenu.getByRole('link', { name: '채용' }).click();

  // 새로 열린 탭 받기
  const newTab = await newTabPromise;

  // 확인: 새 탭 주소가 채용 사이트인지
  await expect(newTab).toHaveURL(/career\.com2us\.com/);
});

test('TC-06 기업 소식 클릭 시 새 탭으로 컴투스온 열림', async ({ page, context }) => {
  await page.goto('https://www.com2us.com/');

  // 상단 '컴투스' 메뉴에 마우스 올리기
  const topMenu = page.getByRole('list').filter({ has: page.getByRole('link', { name: 'IR' }) });
  await topMenu.getByRole('link', { name: '컴투스', exact: true }).hover();

  // 새 탭이 열리기를 기다릴 준비
  const newTabPromise = context.waitForEvent('page');

  // '기업 소식' 클릭
  await topMenu.getByRole('link', { name: '기업 소식' }).click();

  // 새로 열린 탭 받기
  const newTab = await newTabPromise;

  // 확인: 새 탭 주소가 컴투스온인지
  await expect(newTab).toHaveURL(/on\.com2us\.com/);
});

test('TC-07 기업 소식 첫 번째 게시글 클릭 시 상세 페이지 열림', async ({ page }) => {
  // 1. 컴투스온 기업 소식 목록에 접속
  await page.goto('https://on.com2us.com/press_category/com2us/');

  // 2. 첫 번째 게시글 제목 위치를 찾고, 글자를 읽어서 저장
  const firstPost = page.getByRole('main').getByRole('heading', { level: 4 }).first();
  const title = await firstPost.textContent();

  // 3. 첫 번째 게시글 클릭
  await firstPost.click();

  // 4. 확인: 주소에 /press/가 들어 있는지
  await expect(page).toHaveURL(/\/press\//);

  // 5. 확인: 상세 페이지 큰 제목이 저장해 둔 제목과 같은지
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title!);
});

test('TC-08 모바일 화면에서 전체메뉴 버튼을 누르면 메뉴가 펼쳐짐', async ({ page }) => {
  // 1. 화면을 휴대폰 크기로 바꾸고 접속
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('https://www.com2us.com/');

  // 2. 메뉴 열기 전: ESG 메뉴가 안 보여야 함
  await expect(page.getByRole('link', { name: 'ESG' })).toBeHidden();

  // 3. 전체메뉴(☰) 버튼 클릭
  await page.getByRole('link', { name: '전체메뉴' }).click();

  // 4. 메뉴 연 후: ESG 메뉴가 보여야 함
  await expect(page.getByRole('link', { name: 'ESG' })).toBeVisible();
});